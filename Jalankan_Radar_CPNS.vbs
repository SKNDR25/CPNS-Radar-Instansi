Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Start local HTTP + /api/bkn proxy server silently (no-op if already running on port 4175)
serverScript = "D:\CPNS_Radar_Instansi\scripts\local_server.py"
pythonwPath = "D:\laragon\bin\python\python-3.10\pythonw.exe"
If Not fso.FileExists(pythonwPath) Then
    pythonwPath = "pythonw"
End If
WshShell.Run """" & pythonwPath & """ """ & serverScript & """", 0, False
WScript.Sleep 1500

chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

appUrl = "http://127.0.0.1:4175/index.html"
windowParams = " --app=""" & appUrl & """ --window-size=1366,860"

If fso.FileExists(chromePath) Then
    WshShell.Run """" & chromePath & """" & windowParams, 1, False
ElseIf fso.FileExists(edgePath) Then
    WshShell.Run """" & edgePath & """" & windowParams, 1, False
Else
    WshShell.Run "explorer """ & appUrl & """", 1, False
End If
