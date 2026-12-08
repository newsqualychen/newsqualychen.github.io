---
title: 把 Fedora 内置天气的定位改成国内城市
date: 2026-12-07T21:10:00+08:00
draft: false
featured: false
featured_image: Pasted image 20261208171111.png
featured_image_preview: Pasted image 20261208171111.png
summary: 记录如何在 Fedora/GNOME 中把内置天气的定位从自动获取改为国内城市，解决定位漂移到香港、城市库搜不到东莞等问题。
categories:
  - system
tags:
  - Fedora
  - GNOME
  - Linux
---

Fedora Workstation 的「内置天气」默认走自动定位。桌面没有 GPS，自动定位通常会退回到网络定位；如果当前网络走了代理或 VPN，位置很容易被识别成香港或其他境外城市。再加上 GNOME 使用的 libgweather 城市库对国内城市收录并不完整，很多城市在界面里根本搜不到，比如东莞。

这篇文章记录一种通用做法：**不依赖自动定位，按经纬度手动创建城市，再写入 GNOME 的天气设置**。文中的示例是东莞，换成其他国内城市只需要改三个参数。

> 适用环境：Fedora 45 Workstation / GNOME Shell 51 / GNOME Weather 50。  
> 其他使用 GNOME 的发行版也可以参考，原理相同。

---

## 1. 先分清两个「天气」入口

Fedora 内置天气其实有两个入口，分别使用不同的 GSettings 键：

| 入口 | 设置项（GSettings schema） |
| --- | --- |
| 顶栏日历下拉里的天气 | `org.gnome.shell.weather` |
| 「天气」应用（gnome-weather） | `org.gnome.Weather` |

两者的 `locations` 键都是 `av` 类型（variant 数组），数组中的每一项由 `gweather_location_serialize()` 生成。它们默认互不同步，所以下面的脚本会两处一起改。

另外，顶栏天气还有一个 `automatic-location` 开关：

```bash
gsettings get org.gnome.shell.weather automatic-location
```

为 `true` 时，GNOME 会通过 GeoClue 自动获取位置。想让固定城市生效，必须把它关掉。

---

## 2. 查看当前配置

打开终端，执行：

```bash
gsettings get org.gnome.shell.weather locations
gsettings get org.gnome.shell.weather automatic-location
gsettings get org.gnome.Weather locations
```

如果当前定位是香港，输出大致如下：

```text
[<(uint32 2, <('Hong Kong', 'VHHH', true, [(0.38979019379430269, 1.9928751117510946)], [(0.38949931722116538, 1.9928751117510946)])>)>]
true
[<(uint32 2, <('Hong Kong', 'VHHH', true, [(0.38979019379430269, 1.9928751117510946)], [(0.38949931722116538, 1.9928751117510946)])>)>]
```

这段序列化数据里：

- `uint32 2`：序列化版本号，不是城市等级；
- `'Hong Kong'`：显示名称；
- `'VHHH'`：机场 ICAO 代码，自定义位置可以为空；
- `[(纬度弧度, 经度弧度)]`：城市坐标，libgweather 内部使用弧度；
- `automatic-location = true`：允许自动定位。

不管是顶栏还是天气应用，本质上都是往 `locations` 数组里写这样一个序列化地点。

---

## 3. 为什么界面里搜不到所有国内城市

GNOME 的城市数据来自 libgweather 自带的 `Locations.bin`。这个库主要收录世界各地的主要城市和气象站，国内城市并不全。比如它收录了广东、广州、深圳，但**没有东莞**。

可以在终端里验证某个城市是否在库中：

```bash
python3 - <<'EOF'
import gi

gi.require_version('GWeather', '4.0')
from gi.repository import GWeather

keyword = 'Dongguan'   # 想查的城市英文名，或者中文名

world = GWeather.Location.get_world()
stack = [world]
found = False
while stack:
    loc = stack.pop()
    name = (loc.get_name() or '') + ' ' + (loc.get_english_name() or '')
    if keyword.lower() in name.lower():
        print(loc.get_level(), loc.get_name(), loc.get_english_name())
        found = True
    child = loc.next_child(None)
    while child is not None:
        stack.append(child)
        child = loc.next_child(child)

print('找到' if found else '没有找到')
EOF
```

查 `Dongguan` 的输出是「没有找到」，说明界面里也搜不到它。

这种情况下，最直接的办法是**按坐标创建一个独立地点（detached location）**：名称和经纬度都由我们自己指定，不需要修改系统文件，也不需要 root。

---

## 4. 备份原设置

下面的操作只修改当前用户的 dconf 配置，不需要 `sudo`。先备份，方便随时恢复：

```bash
mkdir -p ~/weather-backup
gsettings get org.gnome.shell.weather locations            > ~/weather-backup/shell-locations.txt
gsettings get org.gnome.shell.weather automatic-location   > ~/weather-backup/shell-auto.txt
gsettings get org.gnome.Weather locations                  > ~/weather-backup/app-locations.txt
```

不要备份到 `/tmp`，重启后会被清空。

---

## 5. 一键修改（以东莞为例）

Fedora Workstation 默认已经装了 `python3-gobject` 和 libgweather 的 GI 绑定。把下面的脚本保存成 `set-weather.py`，或者直接在终端里用 heredoc 执行。

```bash
python3 - <<'EOF'
import gi

gi.require_version('GWeather', '4.0')
from gi.repository import GWeather, Gio, GLib

# ===== 只需要改这三行 =====
CITY = '东莞'
LAT = 23.0207
LON = 113.7518
# ========================

# 参数：显示名称、ICAO 代码（没有就写 None）、纬度、经度
loc = GWeather.Location.new_detached(CITY, None, LAT, LON)

# GSettings 需要 av 类型
value = GLib.Variant('av', [loc.serialize()])
print('写入的位置：', value.print_(True))

# 顶栏天气 + 天气应用，两处一起改
for schema in ('org.gnome.shell.weather', 'org.gnome.Weather'):
    Gio.Settings.new(schema).set_value('locations', value)

# 关闭自动定位，避免 GeoClue / 网络定位把位置改回去
Gio.Settings.new('org.gnome.shell.weather').set_boolean('automatic-location', False)

Gio.Settings.sync()
EOF

# 再显式确认一次，防止被后台服务改回去
gsettings set org.gnome.shell.weather automatic-location false
```

脚本做了三件事：

1. 用 `GWeather.Location.new_detached()` 按坐标创建城市；
2. 用 `serialize()` 序列化后写入两个 schema 的 `locations`；
3. 关闭 `automatic-location`，让固定位置优先生效。

如果希望显示英文名，把 `CITY` 改成 `'Dongguan'` 即可。

---

## 6. 常用城市坐标

脚本里的经纬度使用**十进制度数**，不是度分秒。下面是一些常用城市的市中心坐标，可以直接复制：

| 城市 | 纬度 | 经度 |
| --- | --- | --- |
| 北京 | 39.9042 | 116.4074 |
| 上海 | 31.2304 | 121.4737 |
| 广州 | 23.1291 | 113.2644 |
| 深圳 | 22.5431 | 114.0579 |
| 东莞 | 23.0207 | 113.7518 |
| 佛山 | 23.0215 | 113.1214 |
| 珠海 | 22.2710 | 113.5767 |
| 杭州 | 30.2741 | 120.1551 |
| 南京 | 32.0603 | 118.7969 |
| 苏州 | 31.2989 | 120.5853 |
| 成都 | 30.5728 | 104.0668 |
| 重庆 | 29.5630 | 106.5516 |
| 武汉 | 30.5928 | 114.3055 |
| 长沙 | 28.2282 | 112.9388 |
| 西安 | 34.3416 | 108.9398 |
| 郑州 | 34.7466 | 113.6254 |
| 天津 | 39.3434 | 117.3616 |
| 青岛 | 36.0671 | 120.3826 |
| 厦门 | 24.4798 | 118.0894 |
| 昆明 | 25.0389 | 102.7183 |
| 乌鲁木齐 | 43.8256 | 87.6168 |
| 哈尔滨 | 45.8038 | 126.5349 |
| 沈阳 | 41.8057 | 123.4315 |
| 拉萨 | 29.6520 | 91.1721 |

其他城市可以在 [OpenStreetMap](https://www.openstreetmap.org/) 上查询坐标。一般用市中心或常驻区域的坐标即可，不需要非常精确。

---

## 7. 验证

### 7.1 命令行验证

```bash
gsettings get org.gnome.shell.weather locations
gsettings get org.gnome.shell.weather automatic-location
gsettings get org.gnome.Weather locations
```

东莞的设置结果应该是：

```text
[<(uint32 2, <('东莞', '', false, [(0.40178701111385867, 1.9853434400700858)], [(0.40346195123711998, 1.9765853778835782)])>)>]
false
[<(uint32 2, <('东莞', '', false, [(0.40178701111385867, 1.9853434400700858)], [(0.40346195123711998, 1.9765853778835782)])>)>]
```

坐标是弧度，换算回角度就是 `23.0207°N, 113.7518°E`。

### 7.2 界面验证

- 点开顶栏的日期时间，日历面板里应该显示新城市的天气；
- 打开「天气」应用，世界视图里应该出现新城市。

GSettings 修改会实时通知 GNOME Shell，通常不需要重启。如果仍显示旧城市：

1. 关掉日历面板再打开；
2. 注销并重新登录；
3. 检查 `automatic-location` 是否又被改回了 `true`。

---

## 8. 恢复原来的设置

### 恢复为系统默认值

```bash
gsettings reset org.gnome.shell.weather locations
gsettings reset org.gnome.shell.weather automatic-location
gsettings reset org.gnome.Weather locations
```

### 恢复为备份里的旧位置

```bash
gsettings set org.gnome.shell.weather locations "$(cat ~/weather-backup/shell-locations.txt)"
gsettings set org.gnome.shell.weather automatic-location "$(cat ~/weather-backup/shell-auto.txt)"
gsettings set org.gnome.Weather locations "$(cat ~/weather-backup/app-locations.txt)"
```

---

## 9. 常见问题

### 改完还是显示香港

先检查自动定位：

```bash
gsettings get org.gnome.shell.weather automatic-location
```

如果输出 `true`，说明位置仍由 GeoClue / 网络定位决定，执行：

```bash
gsettings set org.gnome.shell.weather automatic-location false
```

此外，代理、VPN、分流规则都可能影响网络定位结果。固定城市时建议关闭自动定位。

### 执行脚本提示找不到 GWeather

安装依赖：

```bash
sudo dnf install python3-gobject libgweather
```

Fedora 45 对应的包名是 `libgweather`，GI 模块为 `GWeather-4.0`。

### 顶栏和天气应用显示的城市不一样

它们是两套独立的设置。本文脚本会同时写入 `org.gnome.shell.weather` 和 `org.gnome.Weather`。如果之后在天气应用里手动添加或删除城市，只会影响应用本身，需要的话再运行一次脚本同步。

### 想恢复自动定位

```bash
gsettings set org.gnome.shell.weather automatic-location true
```

但要注意，自动定位的结果不一定是你想要的城市，尤其在代理或 VPN 环境下。

### 天气数据和当地实况有出入

GNOME 默认使用 met.no（挪威气象局）的预报，按经纬度取点。自定义坐标离气象站较远时，数据可能略有差异，属于正常现象。

### 需要 root 吗

不需要。`gsettings` 和 dconf 都是用户级配置，只影响当前用户。

---

## 10. 命令速查

```bash
# 查看
gsettings get org.gnome.shell.weather locations
gsettings get org.gnome.shell.weather automatic-location
gsettings get org.gnome.Weather locations

# 改回默认
gsettings reset org.gnome.shell.weather locations
gsettings reset org.gnome.shell.weather automatic-location
gsettings reset org.gnome.Weather locations
```

完整修改脚本见第 5 节。核心只有三步：

1. 用 `GWeather.Location.new_detached()` 按经纬度创建城市；
2. 用 `serialize()` 序列化后写入两个 schema 的 `locations`；
3. 关闭 `automatic-location`，避免自动定位覆盖。
