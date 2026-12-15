#define MyAppName "VALVET"
#define MyAppVersion "0.1.0"
#define MyAppPublisher "VALVET"
#define MyAppExeName "valvet.exe"

[Setup]
AppId={{B2D4D56A-91B8-4E3A-8A21-1A2B3C4D5E6F}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\VALVET
DefaultGroupName=VALVET
OutputBaseFilename=VALVET-Setup-x64
OutputDir={#OutputDir}
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=admin
WizardStyle=modern
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2
SolidCompression=yes
CloseApplications=yes
RestartApplications=no

[Files]
Source: "{#ReleaseDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#VCRedistPath}"; DestName: "vc_redist.x64.exe"; Flags: dontcopy

[Icons]
Name: "{group}\VALVET"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\VALVET"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch VALVET"; Flags: postinstall nowait skipifsilent

[Code]
function NeedsVCRedist: Boolean;
var
  Installed: Cardinal;
begin
  Result := not RegQueryDWordValue(HKLM64,
    'SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64',
    'Installed', Installed) or (Installed <> 1);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  Result := '';
  if NeedsVCRedist then
  begin
    if not ExtractTemporaryFile('vc_redist.x64.exe') then
    begin
      Result := 'VALVET could not extract the Microsoft Visual C++ runtime installer.';
      Exit;
    end;
    if not Exec(ExpandConstant('{tmp}\vc_redist.x64.exe'),
      '/install /quiet /norestart', '', SW_HIDE, ewWaitUntilTerminated, ResultCode) then
      Result := 'VALVET could not start the Microsoft Visual C++ runtime installer. Please try again.'
    else if (ResultCode <> 0) and (ResultCode <> 3010) then
      Result := 'The Microsoft Visual C++ runtime installation failed (code ' + IntToStr(ResultCode) + ').';
    if ResultCode = 3010 then
      NeedsRestart := True;
  end;
end;
