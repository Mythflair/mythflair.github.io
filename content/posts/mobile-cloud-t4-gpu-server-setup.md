---
title: "四张 T4 怎样跑起一个大模型：移动云 GPU 服务器配置与实测"
date: 2026-12-08
slug: "mobile-cloud-t4-gpu-server-setup"
description: "记录一台 Ubuntu 四卡 GPU 云主机从网络、SSH、存储、驱动和 Docker 配置，到 Qwen3-8B 单卡与四卡并行测速的全过程。"
categories: ["技术"]
tags: ["GPU", "Ubuntu", "Docker", "CUDA", "llama.cpp", "运维"]
draft: false
cover:
  image: "/images/mobile-cloud-t4-gpu-server-setup/Four-TeslaT4-cloud-gpu-server.webp"
  alt: "四卡 GPU 推理服务器示意图（AI 生成）"
---

致谢
感谢中国移动承德分公司为这次测试提供 GPU 推理服务器。从开通云主机、配置网络，到部署模型、完成四卡并行测试，移动云的操作流程清晰，服务器运行顺畅。四张 T4 在并行推理中保持了接近逐卡测试的生成吞吐，也让我对这套算力能承担哪些实际业务有了更具体的认识。

通信运营商是 AI 时代算力基础设施建设的重要力量。这次我尤其看重的是，中国移动承德分公司愿意把算力资源开放给客户做实测，让我们能从自己的业务出发，摸清性能、使用成本和部署条件。对正在探索 AI 应用的企业来说，有机会亲手搭起来、跑一遍，往往就是从设想走向实践的第一步。

屏幕上出现 `CUDA0: Tesla T4` 的时候，我才确认，Docker 容器终于用上了这张显卡。此前宿主机早就能看到四张 T4，镜像也已经拉完，但第一次启动仍停在一条报错上。后来真正跑出结果，单卡每秒能生成约 35 个 token，四张卡各跑一份模型，合起来接近 140 个。

这篇文章留一份从开机到测速的记录。前半段的网络、驱动、存储和 SSH 初始化，我与 Gemini 一起排查。后半段，我和 ChatGPT 接着完成 Docker GPU 接入、模型下载与校验，以及单卡和四卡并行测试。

![四卡 GPU 推理服务器千问qwen3 8B Token 每单卡算力图](/images/mobile-cloud-t4-gpu-server-setup/Four-TeslaT4-cloud-gpu-server-nvidia-wait-cmd.webp)

<!--more-->

## 一、先摸清机器上的资源

这是一台移动云 GPU 虚拟机，系统是 Ubuntu 22.04，分配了 32 vCPU、标称 128 GiB 内存和一块 2 TiB 数据盘。Linux 的 `free -h` 显示约 125 GiB 内存。四张 Tesla T4 分别由宿主机报告 `15360 MiB` 显存，约合每卡 15 GiB。测速容器里的 CUDA 后端每卡报告约 `14911 MiB`，以后估算模型能否装下，我会以实际运行环境的报告为准。

```bash
cat /etc/os-release
uname -r
lscpu
free -h
lsblk -o NAME,SIZE,FSTYPE,UUID,MOUNTPOINTS
lspci -nn | grep -i nvidia
nvidia-smi -L
nvidia-smi topo -m
```

`lspci` 确认系统枚举到了设备，`nvidia-smi` 再确认 NVIDIA 驱动能与设备通信。四张卡各有自己的显存。要运行一个超过单卡容量的模型，需要由推理框架把权重分配到多张卡上，还要给推理缓存和计算缓冲留空间。[llama.cpp 多 GPU 说明](https://github.com/ggml-org/llama.cpp/blob/master/docs/multi-gpu.md)

## 二、网络、DNS 和软件源

这台机器最初指向云厂商内网 APT 源，默认 DNS 也出现过解析超时。我先检查网关、路由、域名解析和 HTTPS 连通性，确认出站链路可用，再备份原有的 APT 源配置，把 Ubuntu 软件仓库换到可访问的阿里云镜像。随后用 `nmcli` 为活动连接配置可用 DNS，并关闭 IPv4 自动 DNS 覆盖，最终跑通 `apt update`。

换源时我会保留原有发行版代号和更新分支。Docker、NVIDIA 等第三方仓库仍按各自配置管理。下面是以后可以复用的排查顺序。

```bash
ip -br addr
ip route
resolvectl status
getent ahostsv4 mirrors.aliyun.com
curl -I --connect-timeout 10 https://mirrors.aliyun.com/ubuntu/
nmcli -f NAME,DEVICE connection show --active
sudo apt update
```

如果系统由 NetworkManager 管理，可以在确认连接名后采用下面的配置。通过云控制台操作连接重载，便于在远程会话断开时恢复。[NetworkManager DNS 参数](https://networkmanager.dev/docs/api/latest/nm-settings-nmcli.html)

```bash
sudo nmcli connection modify '<连接名>' \
  ipv4.ignore-auto-dns yes ipv4.dns '223.5.5.5 223.6.6.6'
sudo nmcli connection up '<连接名>'
```

这次后来还遇到一个很实际的情况。APT 和 Docker 镜像都能下载，Hugging Face 的 443 端口却一直连接超时。以后遇到下载失败，我会单独测试目标域名和端口，把包管理器、镜像仓库和模型仓库分别查一遍。

## 三、显卡驱动和数据盘

驱动初始化时，`nouveau` 模块占用 GPU，控制台反复输出信息。加入黑名单、更新启动镜像并重启后，四张 T4 都能正常识别。实测 NVIDIA 驱动版本是 `580.196.07`。`nvidia-smi` 显示的 `CUDA Version: 13.0` 是驱动报告的最高支持版本，后面的 CUDA 版 llama.cpp 容器有自己的运行时。[NVIDIA CUDA 与驱动兼容说明](https://docs.nvidia.com/datacenter/tesla/drivers/latest/cuda-toolkit-driver-and-architecture-matrix.html)

下次遇到驱动问题，我会先看当前加载的模块、内核日志和启动状态，再决定是否需要处理模块冲突。

```bash
lsmod | grep -E '^(nouveau|nvidia)'
sudo journalctl -k -b | grep -Ei 'nouveau|nvidia|NVRM'
nvidia-smi
```

确认是模块冲突后，可以参考这套复现步骤。将 `blacklist nouveau` 和 `options nouveau modeset=0` 写入 `/etc/modprobe.d/blacklist-nouveau.conf`，再执行 `sudo update-initramfs -u`，通过云控制台重启并复查 `nvidia-smi`。

模型和下载缓存放在数据盘。初始化时把新数据盘 `/dev/sdb` 格式化为 ext4，并通过 `/etc/fstab` 持久挂载到 `/data`。后续复核时用 `lsblk` 和 `findmnt` 确认盘符、UUID 与挂载点相互吻合。格式化只在确认目标是空白数据盘后执行。`/etc/fstab` 中用 UUID 定位盘，方便在设备名发生变化后继续挂载。下面是挂载条目的示例，UUID 以 `blkid` 的输出为准。

```fstab
UUID=<数据盘UUID>  /data  ext4  defaults  0  2
```

```bash
lsblk -f
sudo blkid /dev/sdb
sudo findmnt --verify
findmnt /data
df -h /data
sudo mkdir -p /data/models /data/hf-cache /data/ms-cache
```

模型权重放进 `/data/models`。`/etc/environment` 里记录 `HF_HOME=/data/hf-cache` 和 `MODELSCOPE_CACHE=/data/ms-cache`，需要读取新值时重新登录。Docker 测速通过只读挂载直接读取 GGUF。初始化时还补了 `/etc/hosts` 的本机名映射，解决了 `sudo` 提示无法解析当前主机名的问题。

## 四、从公网连到 SSH

SSH 一开始在虚拟机内已经启动并监听 22 端口，主机防火墙也没有拦这一条连接，但外面始终连不上。最终定位到云安全组的入站规则。移动云控制台放行对应端口后，公网连接才打通，随后改用云平台提供的 PEM 私钥登录。

```bash
sudo systemctl status ssh
sudo ss -lntp 'sport = :22'

# 在客户端执行，替换文件路径、用户和地址
chmod 600 ./gpu-server.pem
ssh -o IdentitiesOnly=yes -i ./gpu-server.pem user@YOUR_SERVER
```

排查时可以沿着公网映射、云安全组、主机防火墙、SSH 监听和用户认证逐层查。自己复现时，先保留当前会话，用另一个终端确认密钥能登录，再调整密码认证设置。若改过 SSH 服务端配置，先用 `sudo sshd -t` 做语法检查。[Ubuntu OpenSSH 文档](https://documentation.ubuntu.com/server/how-to/security/openssh-server/)

## 五、Docker 能启动，还要让容器看见 GPU

对一台新的 Ubuntu 测试机，可以从发行版仓库安装 `docker.io`。如果采用 Docker 官方仓库，则按官方文档选择 `docker-ce` 的安装流程。下面是使用 Ubuntu 软件包时的复现参考。[Docker 在 Ubuntu 上的官方安装说明](https://docs.docker.com/engine/install/ubuntu/)

```bash
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable --now docker
sudo docker version
sudo docker run --rm hello-world
```

这台机器第一次跑 `llama-bench` 时，`full-cuda` 镜像已经下载完，Docker 仍然报错。

```text
could not select device driver "" with capabilities: [[gpu]]
```

回头检查，机器上已经有 NVIDIA Container Toolkit CLI `1.20.2`，但 Docker 守护进程尚未配置 NVIDIA 容器运行时。在确认 `docker ps` 没有正在运行的业务容器后，我配置运行时、重启 Docker，再用同一个镜像验证。若新机器上缺少 `nvidia-ctk`，先按 NVIDIA 文档添加其软件源并安装 `nvidia-container-toolkit`。[NVIDIA Container Toolkit 安装与配置](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)

```bash
sudo nvidia-ctk --version
sudo docker ps
sudo nvidia-ctk runtime configure --runtime=docker \
  && sudo systemctl restart docker

sudo docker run --rm --gpus device=0 \
  --entrypoint /app/llama-bench \
  ghcr.io/ggml-org/llama.cpp:full-cuda \
  --list-devices
```

看到 `CUDA0: Tesla T4`，这一步才算通过。每个容器只分配一张卡时，它把自己的设备编号记为 0。宿主机上究竟用了哪张卡，仍以 `--gpus device=` 后的编号为准。

## 六、下载模型并做完整性校验

第一轮选了 **Qwen3-8B Q4_K_M**。它是 4-bit GGUF，下载文件约 5.03 GB，适合用来逐张验证。Hugging Face 连续超时后，我换到 ModelScope 上的 Qwen 仓库，下载完成后按 Qwen 发布的 SHA-256 校验，结果是 `OK`。先写临时文件，校验通过后再换成正式文件名。[Qwen 官方 GGUF 文件](https://huggingface.co/Qwen/Qwen3-8B-GGUF/blob/main/Qwen3-8B-Q4_K_M.gguf) · [ModelScope 模型仓库](https://modelscope.cn/models/Qwen/Qwen3-8B-GGUF)

```bash
cd /data/models
model=Qwen3-8B-Q4_K_M.gguf
sha256=d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785
model_url='https://modelscope.cn/api/v1/models/Qwen/Qwen3-8B-GGUF/repo?Revision=master&FilePath=Qwen3-8B-Q4_K_M.gguf'

curl -fL --connect-timeout 15 --retry 2 \
  -o "$model.part" "$model_url" \
  && printf '%s  %s\n' "$sha256" "$model.part" | sha256sum -c \
  && mv "$model.part" "$model"
```

## 七、先逐卡跑，再四卡一起跑

单卡用 `llama-bench` 测 `pp512` 和 `tg128`，各重复五次。`pp512` 是处理 512 个输入 token 的速度，`tg128` 是生成 128 个 token 的速度。复现时把第一段里 GPU 编号依次换成 0、1、2、3。四卡并行时每张卡开一个独立进程，只测 `tg128`，各重复十五次。[llama-bench 参数说明](https://github.com/ggml-org/llama.cpp/blob/master/tools/llama-bench/README.md)

```bash
# 单卡测试。把 device=0 依次换为 1、2、3
sudo docker run --rm --gpus device=0 \
  -v /data/models:/models:ro \
  --entrypoint /app/llama-bench \
  ghcr.io/ggml-org/llama.cpp:full-cuda \
  -m /models/Qwen3-8B-Q4_K_M.gguf \
  -ngl 99 -p 512 -n 128 -r 5
```

下面是整理后的并行复现命令。四个容器的日志分别落到一个新建的临时目录。跑完后看各自的 `tg128`，未生成测速行时显示对应日志。

```bash
sudo -v
bench_dir=$(mktemp -d)

for gpu in 0 1 2 3; do
  sudo -n docker run --rm --gpus "device=$gpu" \
    -v /data/models:/models:ro \
    --entrypoint /app/llama-bench \
    ghcr.io/ggml-org/llama.cpp:full-cuda \
    -m /models/Qwen3-8B-Q4_K_M.gguf \
    -ngl 99 -p 0 -n 128 -r 15 \
    >"$bench_dir/gpu-$gpu.log" 2>&1 &
done
wait

for logfile in "$bench_dir"/gpu-{0,1,2,3}.log; do
  awk '/tg128/ { print FILENAME, $0; found=1 } END { exit !found }' \
    "$logfile" || cat "$logfile"
done
```

测速使用 CUDA 后端，llama.cpp 构建号为 `13043`，提交标识为 `6606b17dd`。以下单位均为 **token/s**。

| 显卡 | 单卡输入处理 `pp512` | 单卡文本生成 `tg128` | 四卡同时运行 `tg128` |
|---|---:|---:|---:|
| GPU 0 | 1,153.24 | 34.60 | 34.50 |
| GPU 1 | 1,122.25 | 36.65 | 36.41 |
| GPU 2 | 1,169.41 | 35.61 | 35.34 |
| GPU 3 | 1,157.64 | 35.20 | 33.70 |
| **生成速度合计** | — | **142.06** | **139.95** |

四个副本同时运行时，生成速度合计约为逐卡测速合计的 **98.5%**。两轮的重复次数不同，单卡轮还另跑了输入处理测试，所以这个比例适合当作本机的粗略对照。本轮能确认的是，四张卡各自生成时均有约 34–36 token/s 的表现。单个模型跨四张卡运行的速度、长上下文的余量，以及业务请求的端到端延迟，需要用各自的负载另测。

## 八、这台机器接下来怎么用

我更关心它每天能接住多少具体工作。拿经营问数来说，“某家店上个月销售额和去年同期相比怎么样”这类问题，时间、门店和指标口径都能在现有报表里核对。模型负责理解提问和解释结果，计算仍由已有的数据口径和查询逻辑承担。员工评价里的评语归纳，也适合在受控环境里先做小范围批处理。

下一轮我会拿同一批销售、毛利、同比和库存问题，对比本地 8B、14B 与现有方案的结果正确率、首字延迟和完整响应时间。到那时，才能判断一张 T4 能承担多少日常问数，另外几张卡又能并行接哪些任务。

nvidia-smi命令:

![调试好的四卡 GPU 推理服务器GPU列表](/images/mobile-cloud-t4-gpu-server-setup/Four-TeslaT4-cloud-gpu-server-nvidia-nvidia-cmd.webp)


