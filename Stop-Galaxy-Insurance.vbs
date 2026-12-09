Set objShell = CreateObject("WScript.Shell")
objShell.Run """C:\Program Files\nodejs\node.exe"" ""D:\galaxy-insurance\scripts\stop-service.mjs""", 0, True
MsgBox "GALAXY INSURANCE background server stopped.", 64, "GALAXY INSURANCE"
