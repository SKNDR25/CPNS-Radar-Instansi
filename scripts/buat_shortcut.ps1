$WshShell = New-Object -ComObject WScript.Shell
$Desktop = [Environment]::GetFolderPath('Desktop')
$Shortcut = $WshShell.CreateShortcut("$Desktop\Radar Peluang CPNS 2026.lnk")
$Shortcut.TargetPath = 'wscript.exe'
$Shortcut.Arguments = '"D:\CPNS_Radar_Instansi\Jalankan_Radar_CPNS.vbs"'
$Shortcut.WorkingDirectory = 'D:\CPNS_Radar_Instansi'
$Shortcut.Description = 'Radar Peluang & Proyeksi 22 Instansi CPNS 2026'
$Shortcut.Save()
Write-Output "Shortcut created at $Desktop\Radar Peluang CPNS 2026.lnk"
