Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

appUrl = "file:///D:/CPNS_Radar_Instansi/index.html"
windowParams = " --app=""" & appUrl & """ --window-size=1366,860"

If fso.FileExists(chromePath) Then
    WshShell.Run """" & chromePath & """" & windowParams, 1, False
ElseIf fso.FileExists(edgePath) Then
    WshShell.Run """" & edgePath & """" & windowParams, 1, False
Else
    WshShell.Run "explorer """ & appUrl & """", 1, False
End If
