Set objShell = CreateObject("WScript.Shell")
strProjectDir = "D:\galaxy-insurance"
strNodeExe = "C:\Program Files\nodejs\node.exe"
strScript = strProjectDir & "\scripts\service-runner.mjs"

' Start service runner completely hidden (no command prompt / no npm needed)
objShell.Run """" & strNodeExe & """ """ & strScript & """", 0, False

' Wait up to ~15 seconds for http://127.0.0.1:3000/api/health before opening browser
Set objHTTP = CreateObject("MSXML2.ServerXMLHTTP.6.0")
Dim i
For i = 1 To 30
  On Error Resume Next
  objHTTP.Open "GET", "http://127.0.0.1:3000/api/health", False
  objHTTP.Send
  If Err.Number = 0 And objHTTP.Status = 200 Then
    Exit For
  End If
  Err.Clear
  On Error GoTo 0
  WScript.Sleep 500
Next
On Error GoTo 0

objShell.Run "http://localhost:3000", 1, False
