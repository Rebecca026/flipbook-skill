# 制作与构建

把 S 设为本文件所在目录的上一级。所有工作文件都放在当前任务工作区。构建器使用 Python 3.9+ 标准库，无网络调用。它负责把你创作的内容、图像、动画和音频组装成作品，输入地名只完成初始化，后面的教学创作、画面制作、定位及验收也由你执行。

## 创建项目

```sh
python3 "$S/scripts/atlas.py" init work/shanghai --key shanghai --en "Shanghai" --zh 上海 --kind city --level "小学三年级 A1" --voice en-GB
```

地区用 region，国家用 country。key 每个版本用唯一的英文小写标识，隔离收藏。英语地区可选 en-GB、en-US、en-CA、en-AU、en-NZ、en-IN、en-SG、en-IE。

## 编写 atlas.json

可查看 [可运行样例](../assets/example/atlas.json) 的结构。字段名由播放器使用，展示文字可改。保持纯文本，直双引号换为弯引号。场景和词条 ID 用小写字母开头，其后可用字母、数字和下划线。

- `meta` 保存地点、范围、年级、发音。用 `sources` 记录核验过的来源，每项为 [显示名, HTTPS 页面地址]。在可选 `credits` 里标出插画和配音来源、示意内容。不要把私密材料或任何密钥写入项目。
- `pages` 是场景 ID 到对象的字典，首页 ID 固定为 home。每页的 `en,zh` 是标题，`ex,cn` 为简短观察句和译文。长标题给 `short` 短英文名。别名写在单个 `aliases` 字符串里，方便中英搜索。`art` 用英语说清这一页特有的视角、可见物、地方细节、与上页的视觉衔接、给动画留出的空路或水道。生成后按实际成图修改 `focus,spots,motion`。`more` 可列一至四个建议去处，省略时自动取前三个热点目的地。
- `words` 是词条 ID 到对象的字典。每个词有 en、zh、ex、cn 和可选 ipa。IPA 不加斜杠，不确定就省略。例句能跨页成立时复用同一个 ID。多义词按词义分开。例句随上下文改变时建立独立词条。
- `tour` 是从 home 开始的场景 ID 数组，跟随画中可见入口走一条完整主线。相邻两项之间需要有实际热点，末尾自动回首页，数组中不必再写一次 home。常规作品至少展示四个不同场景。可重复经过某个路口，引向另一条支线。

一个热点与词条的对应示例，坐标需按实图改变。

```json
{
  "id": "ferry", "x": 72, "y": 79, "rx": 6, "ry": 5,
  "label": [84, 63], "to": "on_board", "title": "Board the ferry", "caption": "登上渡轮"
}
```

```json
{
  "ferry": {"en":"ferry","zh":"渡轮","ipa":"ˈferi","ex":"The ferry crosses the river.","cn":"渡轮驶过江面。"}
}
```

`spots` 是以上热点的数组。x、y、rx、ry 为整幅画的百分比，前两个是中心，后两个是半宽、半高。以整图左上角为原点，不能按去掉左侧留白的宽度计算。用实图中目标中心像素除以图片宽高再乘 100。物体放在 x 大于 29 的区域。手机只截取整图的右侧约 73%。`label` 为引线文字的位置，只给主入口加，推荐每页两三个，保留空白。每页第一个词条优先选主体。没有 to 时点物体进入词汇，指定 to 则进入另一层。每页至少有一个入口和一个引线标注。含糊或被遮挡的目标可用 `quiz:false`，每页保留至少三个可听辨目标。所有页面可从首页通过画中物体抵达。动画详见 [画内动作](motion.md)。

## 制作图和声音

先写每个场景的 art 和文字，执行下面的命令。后续词汇修改后重新运行以刷新朗读清单。

```sh
python3 "$S/scripts/atlas.py" brief work/shanghai
```

按 plates.md 逐张生成横向 16:9 插图，每个场景独立构图。把成图放进 plates/，按场景 ID 命名，例如 home.webp、on_board.png。支持 png、webp、jpg、jpeg，每个 ID 只保留一个版本。维持相同纸色、线宽和视角。建议先看首页和一个内部场景，再做余下图。生成后逐图找出物件实际位置，检查场景间物体的一致性。

按 speech.json 的映射准备英文朗读。audio/ 下用清单键作为文件名，后缀 mp3 或 wav。p 加场景 ID 表示标题，f 表示场景句，w 加词条 ID 表示单词，s 表示例句。先试听一个地名、物体词和例句再批量合成。同一图鉴音色与口音保持一致。若缺少语音资源，普通构建会报告需设备朗读的数量。只有实测声音后才宣称发音可用。

## 构建和检查

```sh
python3 "$S/scripts/atlas.py" check work/shanghai
python3 "$S/scripts/atlas.py" build work/shanghai --out outputs/Shanghai.html
```

在 build 后加 `--require-audio` 可拒绝缺音频的构建。build 也会检查资源和热点引用。metadata 及静态检查通过后，仍要看实际画面，标注是否落对物体需按图判断。

本机已有 Playwright 和 Chromium 时可运行以下检查。若 Chromium 安装在其他位置，使用环境变量 ATLAS_CHROME 指向本机可执行文件。缺少这些工具可直接在可用浏览器中测试相同功能。

```sh
node "$S/scripts/smoke.cjs" outputs/Shanghai.html work/qa
```

第二个参数是已有目录中的截图前缀。测试进入、后退、自动漫游接管、点词、收藏、听音题、移动前后帧、热点与三种屏宽。测试不判断口音和画面真伪。滑过一个完整运动周期，避开物体互穿、引线挡路和空处误触。

复现技能内的五景小样时可直接运行下面的命令。这个样例只展示组件和教学交互，英国城市路线无需套用到新地点。

```sh
python3 "$S/scripts/atlas.py" build "$S/assets/example" --out work/sample.html --require-audio
```

## 可选的实时扩展

用户明确希望任意点继续生成时，可给 build 添加 `--studio outputs/Shanghai-Studio.zip`。包中包含 Atlas.html、项目素材、atlas.json、本机 Python 服务与说明。服务默认关闭。按 [实时说明](../assets/studio.md) 设置可用模型，在本机启用。新页面是图像生成结果，含词汇与转场。原预绘画面的逐物件动画不会自动扩展到新图。报告实际测试条件和费用边界。
