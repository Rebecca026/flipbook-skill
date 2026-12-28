# 我复刻了 X 上爆火的 Flipbook，做成了一个 Codex Skill

小时候看图画书，总想知道画里的那扇门推开后是什么样。现在，试着点一下伦敦的大笨钟，再点一次齿轮。镜头会带你走进机芯室，看看指针是怎么动起来的。

**[打开三本互动图鉴](https://rebecca026.github.io/flipbook-skill/)**　·　**[下载原始 Skill](https://github.com/Rebecca026/flipbook-skill/releases/download/v1.0.0/flipbook.zip)**　·　[安装方法](#install)　·　[查看 SKILL.md](flipbook/SKILL.md)

[![点击体验。走进大笨钟的机芯室，登上上海渡轮，在迪士尼打开宝箱](previews/tour.gif)](https://rebecca026.github.io/flipbook-skill/)

## 选一条路线，点进画里

| 点击体验 | 可以这样玩 | 场景数 |
| --- | --- | ---: |
| [伦敦 · 英国篇](https://rebecca026.github.io/flipbook-skill/london/) | 从大笨钟走进机芯室，听听 **gears** 怎么读。回到英国全图，还能去爱丁堡。 | 28 |
| [上海](https://rebecca026.github.io/flipbook-skill/shanghai/) | 在黄浦江上找到渡轮，登上驾驶舱，找一找 **compass**。逛完再去南京路步行街。 | 21 |
| [上海迪士尼乐园](https://rebecca026.github.io/flipbook-skill/disneyland/) | 从宝藏湾登上帆船，推开船长室的门。哪把 **key** 能打开宝箱？ | 28 |

三本图鉴共 77 个预设场景，打开网页就能玩。点画里的物件听英文，或切到听音找物，让孩子根据发音在图中找答案。想先看看路线，也可以打开自动漫游。

<a id="install"></a>

## 用原始 Skill 做自己的城市

1. 下载 [flipbook.zip](https://github.com/Rebecca026/flipbook-skill/releases/download/v1.0.0/flipbook.zip) 并解压。把里面的 `flipbook` 文件夹放到 `~/.codex/skills/` 下。确认文件路径为 `~/.codex/skills/flipbook/SKILL.md`。
2. 在 Codex 里新开一个会话。如果技能列表还没刷新，重启 Codex。
3. 试试把下面的杭州换成你喜欢的城市。

> 用 $flipbook 做一本杭州的双语图鉴。从西湖全景点进一艘游船，再走进船舱。让水面泛起波纹，给孩子出三道听音找物题。

Skill 会指导 Codex 规划路线、编写双语词条、制作插画和配音，再把它们打包成可离线打开的 HTML。制作新地点需要准备对应的图像和语音素材，可以用你的素材或可用的生成工具。缺少录音时，播放器可以调用设备朗读。

## 本地运行随包示例

原版 [flipbook/](flipbook/) 自带五个场景和录音。克隆仓库后，在仓库根目录用 Python 3.9 或更高版本执行以下命令，随后用浏览器打开 `example.html`。

```sh
python3 flipbook/scripts/atlas.py check flipbook/assets/example
python3 flipbook/scripts/atlas.py build flipbook/assets/example --out example.html --require-audio
```

想自己调整细节，可以看[路线设计](flipbook/references/routes.md)、[画内动作](flipbook/references/motion.md)和[制作与构建](flipbook/references/build.md)。三个完整展示项目单独放在 [docs/](docs/)，不需要装进技能目录。

---

交互灵感来自 [Flipbook](https://flipbook.page/)。这是个人复刻的英语学习项目，与原作和相关景区、乐园无官方关联。图中路线和建筑细节用于教学示意。
