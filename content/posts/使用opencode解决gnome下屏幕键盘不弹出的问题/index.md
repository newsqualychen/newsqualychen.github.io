---
title: 使用 OpenCode 解决 GNOME 屏幕键盘弹不出的问题
date: 2026-12-07T21:15:00+08:00
draft: false
featured: false
featured_image: Pasted image 20261208171627.png
featured_image_preview: Pasted image 20261208171627.png
summary: 在 HP Elite x2 G4 二合一设备上，Fedora + GNOME 的原生屏幕键盘经常不弹出。记录从网页版 AI 到 OpenCode 的排查过程，以及最终写出的 OSK 控制扩展。
categories:
  - ai
tags:
  - opencode
  - gnome
  - fedora
---
![[Pasted image 20261208171627.png]]
## 背景：一台不太「开箱即用」的二合一

自从把 Fedora 装到 HP Elite x2 G4 上当作主力系统，整体体验很满意，但这台二合一和 Linux 的磨合并不轻松。刚上手时遇到的问题包括：

1. 显卡解码器不全，需要额外安装第三方解码；
2. 中文输入法要自己配置，一开始用的是 fcitx5 + 雾凇拼音；
3. 自动旋转屏幕偶尔失灵，开关一下扩展能恢复；
4. 屏幕键盘弹不出来，解锁进入系统后点输入框完全没有反应；
5. 指纹识别没法使用。

前面几个问题都还算好解决，唯独屏幕键盘一直很头疼。之前我只是把 Ubuntu、Debian、Arch 当服务器用，不需要图形界面；Fedora 更是第一次作为桌面系统使用，文档和社区都没怎么看，纯粹是为了体验 Linux 桌面。用了一个多月，确实比 macOS 方便很多，除了少数 AI 工具还没有 Linux 客户端，其它都很不错。

## 屏幕键盘到底卡在哪

真正麻烦的地方在于，GNOME 的原生屏幕键盘并不是「打不开」这么简单，而是在二合一设备上有一连串相互关联的问题：

- 解锁后点输入框，OSK 没有反应；
- Chrome 等 XWayland 应用里点输入框，原生 OSK 不弹出；
- OSK 弹出后，IBus 的候选弹窗立刻被 GNOME 隐藏，拼音串和候选词都看不见；
- 横屏时候选弹窗还会翻到输入框下方，把屏幕键盘盖住；
- 候选词数量一变，OSK 顶部的候选栏就跟着缩放，按键位置飘来飘去；
- 中文输入时键盘还会自动切到大写锁定。

单独看每个问题都不大，但它们叠在一起，平板模式基本没法正常打字。

## 网页版 AI 为什么没解决

一开始我找的是网页版 Gemini、Grok 和 ChatGPT。它们给出的命令和脚本并不是完全没用，但很难真正解决问题，经常在同一个地方反复打转。

现在回头看，原因也不难理解：系统级问题需要反复「看日志 → 改文件 → 执行 → 观察结果」。网页版 AI 只能看到我手动复制过去的一小段输出，上下文有限，也没法自己检查系统状态，更没法连续验证十几轮。只要中间漏掉一个日志或一个配置文件，排查就会卡住。

## 换成 OpenCode 之后

抱着试试看的心态，我装了 OpenCode。

第一次把需求完整描述给它之后，体验可以说是惊喜：它会自己在系统里工作，读取日志、检查设备传感器事件、查看系统报错，然后告诉我做了什么、有哪些方案。我不需要再把终端输出复制出来贴给 AI，这个体验比网页版舒服太多。

更关键的是上下文连续性。屏幕键盘这个扩展前后改了十几个版本，中间还有备份和回滚；重新打开会话后，OpenCode 能接着之前的思路继续排查，而不是像很多工具那样，重启后还要我重新用一大段文字交代背景。

整个交互过程基本就是：告诉它「现在还有哪个 bug、哪里不好用」，然后看它查日志、改代码、验证结果。对于我这种不熟悉 GNOME Shell 内部结构的人来说，这种方式非常友好。

## 最终写出来的扩展

最后做出来的是一个 GNOME Shell 扩展：**GNOME OSK Control**。

它不是在重新造一个输入法，而是给 GNOME 原生 OSK 做最小限度的桥接和补丁，不接管原生键盘的显示/隐藏逻辑，所以稳定性和响应速度都不错。主要功能包括：

- **顶栏键盘开关**：默认关闭，需要时手动打开；平板模式下也固定可见；
- **接上底座自动关闭**：插回键盘底座时自动收起 OSK，分离后不会自动打开，避免误触；
- **X11 / IBus 焦点桥接**：点输入框自动弹出，点外部延迟收起（带 250ms 去抖）；
- **候选弹窗常显**：去掉 GNOME `ibusCandidatePopup.js` 里「OSK 弹出就隐藏候选」的限制，拼音和候选词能正常显示；
- **候选弹窗固定在输入框上方**：强制 `St.Side.BOTTOM`，并补上 `boxpointer.js` 缺失的 Y 方向 clamp，横屏时不再挡住键盘；
- **固定数字行**：OSK 顶部固定显示 `1 2 3 4 5 6 7 8 9 0`，候选词出现或消失时键盘不再缩放；
- **数字键双用途**：有候选时点数字选词，没有候选时就是普通数字键；
- **关闭自动大写**：中文输入不会莫名锁 Shift。

扩展按 GNOME Shell 45–51 的 ES module 格式编写，我当前的环境是 Fedora + GNOME 51 + IBus + Rime。底座状态通过 `/sys/bus/usb/devices/1-7` 这个 USB 节点判断，不同设备需要按自己的硬件改路径。

项目地址：

<https://github.com/newsqualychen/gnome-osk-control>

## 安装与使用

如果只是想把现成的扩展装上，可以直接用 Git：

```bash
git clone https://github.com/newsqualychen/gnome-osk-control.git
cd gnome-osk-control

# 目录名必须和 metadata.json 里的 uuid 完全一致
mkdir -p ~/.local/share/gnome-shell/extensions/
cp -r osk-control@newsqualychen.github.io ~/.local/share/gnome-shell/extensions/

gnome-extensions enable osk-control@newsqualychen.github.io
```

然后**注销并重新登录一次**。

几个容易踩的坑：

- 扩展目录名、`metadata.json` 里的 `uuid`、`gnome-extensions list` 显示的名字必须完全一致；
- GNOME 51 会缓存 Shell 的 ES module，改完代码后 `disable/enable` 或 `Alt+F2 r` 经常不生效，必须重新登录；
- 这个扩展不和 fcitx5 配合，请确保 fcitx5 没有开机自启，避免和 IBus 抢输入上下文；
- 日志在 `/tmp/opencode/osk-simple.log`，排查时可以先看这里；
- 用 Rime 的话，建议把每页候选数设为 9，正好对应顶部的 10 个数字键。

`~/.config/ibus/rime/default.custom.yaml` 示例：

```yaml
patch:
  "menu/page_size": 9
  "style/horizontal": false
```

改完执行 `ibus restart`。

## 最后

这次经历让我对「AI 辅助系统调试」有了比较直观的感受：真正有用的不是某一段代码，而是能持续读日志、改配置、验证结果的完整闭环。OpenCode 在这个场景里确实省了大量来回复制粘贴的时间，也让一个原本不知道从哪下手的 GNOME 问题，最后变成了一个可以开源出来给别人用的扩展。

扩展已经放在 GitHub 上，使用中遇到问题或者有更好的实现思路，欢迎提 issue。
