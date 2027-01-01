# 掼蛋喵安卓单机版

[下载安卓教练版 v1.2](https://raw.githubusercontent.com/lYC92/guandan-miao/a30eb5574f67fe692ed10582c9253f6a9f93dfe8/GuandanMiao-Coach-v1.2.apk) · [文件 SHA-256](https://raw.githubusercontent.com/lYC92/guandan-miao/a30eb5574f67fe692ed10582c9253f6a9f93dfe8/SHA256SUMS.txt)

安卓教练版和原版都支持 Android 8.0 及以上，目标版本为 Android 15。应用内置牌局页面与图标，使用系统 WebView 渲染，不申请网络和存储权限。两版使用不同的包名和签名，可同时安装。存档归各自应用独享，卸载或清除数据会删除对应存档。

## 安卓教练版（Linux）

应用名为「掼蛋喵·教练版」，包名为 `com.guandanmiao.coach`，版本为 1.2（11）。构建脚本仅在打包时改写应用 ID 和显示名称，复用现有的 MainActivity。

维护者需要 Node.js 22 或更高版本、JDK 17 或 21、Android SDK Platform 35、Build Tools 35.0.0、zip 和 unzip。测试还需要 Playwright 和 Chromium，可用 `CHROME_PATH` 指定浏览器路径。

在项目根目录运行以下命令。设置 `ANDROID_HOME` 指向 SDK 根目录，或分别设置 `GM_BUILD_TOOLS` 和 `GM_ANDROID_JAR` 指向构建工具目录及平台 android.jar 文件。

```sh
export ANDROID_HOME=/path/to/android-sdk
export GM_SIGNING_DIR=/path/to/private-signing-directory
./android/build-coach.sh
node android/test-apk.cjs GuandanMiao-Coach-v1.2.apk
```

- `GM_SIGNING_DIR` 必须指向仓库外的私有目录，内含原教练版密钥库 `coach.p12`（别名 `guandanmiao-coach`）和仅含一行密码的 `password`。目录权限设为 700，两个文件均设为 600。请分开安全备份，不要上传至仓库或 Release。
- 构建流程校验签名、包名、启动入口、权限、资源对齐和离线页面。教练版签名证书的 SHA-256 指纹为 `e8062da541fc311ad3437731407086a09f45f6047267a2749ec857a06b0cdedb`。后续覆盖安装需要相同包名和证书，发布时在脚本中递增版本号与版本代码。
- 测试直接读取 APK 中的页面，使用断网的无头 Chromium 检查两套起手分组和选牌、逐手讲解、备选打法、三种对手风格、记牌、横竖屏、返回和读档。Android 系统安装与返回手势需另行验证。

## 原版（Windows）

已有原版签名的维护者可在项目根目录打开 PowerShell，构建原包名 `com.guandanmiao.offline` 的 `GuandanMiao-v1.1.apk`。此流程和教练版的签名互相独立。

```powershell
.\android\build.ps1
node android/test-apk.cjs GuandanMiao-v1.1.apk
```

编译脚本使用本机 `%LOCALAPPDATA%\GuandanMiao\AndroidTools` 下的 Microsoft OpenJDK 17.0.21、Android SDK Platform 35 和 Build Tools 35。签名文件和 Windows 用户保护的密码保存在 `%LOCALAPPDATA%\GuandanMiao\Signing`。原版升级需保留这一目录，并提高 `AndroidManifest.xml` 中的版本号。

## 局域网下载

手机和电脑处于同一网络时，在项目根目录运行 `node server.cjs --lan`，打开提示的网址并在末尾加上 `app.apk`。如果同时存在两个安装包，此路径优先提供教练版。发布新版本时请同步修改 `server.cjs` 中的文件名。
