$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$base = Join-Path $env:LOCALAPPDATA 'GuandanMiao'
$kit = Join-Path $base 'AndroidTools'
$tools = Join-Path $kit 'build-tools\android-15'
$android = Join-Path $kit 'platform\android-35\android.jar'
$java = Join-Path $kit 'jdk\jdk-17.0.21.1+2\bin'
$keys = Join-Path $base 'Signing'
$store = Join-Path $keys 'guandanmiao.p12'
$auth = Join-Path $keys 'password.dpapi'
$work = Join-Path $base ('work-' + [guid]::NewGuid().ToString('N'))
$apk = Join-Path $work 'signed.apk'
function Invoke-BuildStep {
    param([string]$Tool, [string[]]$Parameters)
    & $Tool @Parameters
    if ($LASTEXITCODE -ne 0) {throw "Build step failed: $Tool ($LASTEXITCODE)"}
}
Push-Location $project
try {
    foreach ($folder in @($keys,$work,"$work\assets","$work\classes","$work\dex","$work\res\drawable-nodpi")){
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
    }
    Invoke-BuildStep 'node.exe' @('build.cjs')
    Invoke-BuildStep 'node.exe' @('android/offline.cjs',"$work\assets")
    Copy-Item -Path "$PSScriptRoot\res\*" -Destination "$work\res" -Recurse
    Copy-Item -LiteralPath "$project\badge.png" -Destination "$work\res\drawable-nodpi\kitten.png"
    Invoke-BuildStep "$tools\aapt2.exe" @('compile','--dir',"$work\res",'-o',"$work\res.zip")
    Invoke-BuildStep "$tools\aapt2.exe" @('link','-o',"$work\base.apk",'-I',$android,'--manifest',"$PSScriptRoot\AndroidManifest.xml",'-A',"$work\assets","$work\res.zip")
    Invoke-BuildStep "$java\javac.exe" @('-encoding','UTF-8','--release','8','-classpath',$android,'-d',"$work\classes","$PSScriptRoot\MainActivity.java")
    Invoke-BuildStep "$java\jar.exe" @('cf',"$work\classes.jar",'-C',"$work\classes",'.')
    Invoke-BuildStep "$java\java.exe" @('-cp',"$tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','26','--release','--lib',$android,'--output',"$work\dex","$work\classes.jar")
    Invoke-BuildStep "$java\jar.exe" @('uf',"$work\base.apk",'-C',"$work\dex",'classes.dex')
    Invoke-BuildStep "$tools\zipalign.exe" @('-f','4',"$work\base.apk","$work\aligned.apk")
    if (!(Test-Path -LiteralPath $auth)) {
        if (Test-Path -LiteralPath $store) {throw 'Original signing password is missing'}
        $random = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        $rng.GetBytes($random)
        $rng.Dispose()
        $secret = ConvertTo-SecureString -String ([Convert]::ToBase64String($random)) -AsPlainText -Force
        ConvertFrom-SecureString $secret | Set-Content -LiteralPath $auth -Encoding ASCII
    }
    $secret = Get-Content -LiteralPath $auth | ConvertTo-SecureString
    $env:GM_SIGN = [System.Net.NetworkCredential]::new('sign',$secret).Password
    if (!(Test-Path -LiteralPath $store)) {
        Invoke-BuildStep "$java\keytool.exe" @('-genkeypair','-alias','guandanmiao','-keystore',$store,'-storetype','PKCS12','-storepass:env','GM_SIGN','-keyalg','RSA','-keysize','3072','-validity','10950','-dname','CN=GuandanMiao Offline')
    }
    $signer = "$tools\lib\apksigner.jar"
    Invoke-BuildStep "$java\java.exe" @('-jar',$signer,'sign','--ks',$store,'--ks-key-alias','guandanmiao','--ks-pass','env:GM_SIGN','--v4-signing-enabled','false','--out',$apk,"$work\aligned.apk")
    $env:GM_SIGN = $null
    Invoke-BuildStep "$java\java.exe" @('-jar',$signer,'verify','--verbose','--print-certs',$apk)
    Invoke-BuildStep "$tools\zipalign.exe" @('-c','4',$apk)
    Invoke-BuildStep "$tools\aapt2.exe" @('dump','badging',$apk)
    Invoke-BuildStep "$tools\aapt2.exe" @('dump','permissions',$apk)
    $out = Join-Path $project 'GuandanMiao-1.5.0.apk'
    Copy-Item -LiteralPath $apk -Destination $out -Force
    Get-FileHash -LiteralPath $out -Algorithm SHA256 | Format-List
} finally {
    $env:GM_SIGN = $null
    Pop-Location
}
