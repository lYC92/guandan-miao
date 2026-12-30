# 掼蛋喵安卓单机版

v1.1 的 GitHub Release 提供离线网页和源码。以下步骤供持有原签名的维护者构建可覆盖安装的 APK。

构建后在项目根目录生成 `GuandanMiao-v1.1.apk`。包名为 `com.guandanmiao.offline`，最低 Android 8.0，目标 Android 15。应用内置牌局页面与图标，使用系统 WebView 渲染，不申请网络和存储权限。存档归应用独享，卸载或清除应用数据会删除存档。

## 重新打包

先按下方说明准备本地工具，再在项目根目录打开 PowerShell，运行下面的命令。

```powershell
.\android\build.ps1
node android/test-apk.cjs
```

编译脚本使用本机 `%LOCALAPPDATA%\GuandanMiao\AndroidTools` 下的 Microsoft OpenJDK 17.0.21、Android SDK Platform 35 和 Build Tools 35。先生成离线页面，再将它封装进 APK。测试从成品中读取页面并在断网的无头 Chrome 中模拟操作，真机安装和系统返回键仍需在 Android 上验证。

## 升级与分发

- 签名文件和 Windows 用户保护的密码保存在 `%LOCALAPPDATA%\GuandanMiao\Signing`。后续覆盖安装要使用原签名和包名。请妥善保留签名，不要对外分发此目录。
- 发布新版本时提高 `AndroidManifest.xml` 中的版本号，同步调整构建脚本、测试及 `server.cjs` 中的文件名。
- 临时网页下载路径为 `/app.apk`。若原预览已停止，可运行根目录的 `Start-LAN.cmd`，把窗口显示的网址末尾加上 `app.apk`。手机和电脑需在同一网络。
