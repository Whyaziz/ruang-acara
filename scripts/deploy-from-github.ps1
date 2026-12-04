$ErrorActionPreference = 'Stop'

$repo = 'Whyaziz/ruang-acara'
$server = 'root@163.52.135.4'
$port = '4083'
$key = Join-Path $env:USERPROFILE '.ssh/id_ed25519'
$asset = 'ruang-acara-linux.tar.gz'
$transferId = [Guid]::NewGuid().ToString('N')
$upload = "/root/.ruang-acara-releases/$transferId"
$work = Join-Path ([IO.Path]::GetTempPath()) "ruang-acara-release-$transferId"
$options = @('-i', $key, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes',
    '-o', 'StrictHostKeyChecking=yes', '-o', 'ConnectTimeout=15')

try {
    $release = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -TimeoutSec 20
    if ($release.tag_name -notmatch '^deploy-[a-f0-9]{40}$') {
        throw 'Rilis terbaru bukan hasil build deploy Ruang Acara.'
    }
    $base = "https://github.com/$repo/releases/download/$($release.tag_name)"
    New-Item -ItemType Directory -Path $work | Out-Null
    foreach ($name in @($asset, "$asset.sha256")) {
        & curl.exe --fail --silent --show-error --location --retry 2 --max-time 150 "$base/$name" --output (Join-Path $work $name)
        if ($LASTEXITCODE -ne 0) { throw "Gagal mengunduh $name dari GitHub." }
    }
    $expected = ((Get-Content -Raw -LiteralPath (Join-Path $work "$asset.sha256")).Trim() -split '\s+')[0]
    if ($expected -notmatch '^[a-f0-9]{64}$' -or (Get-FileHash -LiteralPath (Join-Path $work $asset)).Hash -ne $expected) {
        throw 'Checksum paket GitHub tidak cocok.'
    }

    & ssh -T -p $port @options $server "umask 077; mkdir -p '$upload'"
    if ($LASTEXITCODE -ne 0) { throw 'Gagal menyiapkan folder privat di server.' }
    & scp -P $port @options (Join-Path $work $asset) (Join-Path $work "$asset.sha256") "${server}:$upload/"
    if ($LASTEXITCODE -ne 0) { throw 'Gagal mengirim paket build ke server lewat SSH.' }
    $remote = "/usr/local/sbin/deploy-ruang-acara '$upload' && rm -f -- '$upload/$asset' '$upload/$asset.sha256' && rmdir -- '$upload'"
    & ssh -T -p $port @options $server $remote
    if ($LASTEXITCODE -ne 0) { throw 'Deploy gagal. Periksa pesan server.' }
}
finally {
    foreach ($name in @($asset, "$asset.sha256")) {
        $file = Join-Path $work $name
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
    if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work }
}
