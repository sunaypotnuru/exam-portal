@echo off
setlocal EnableExtensions DisableDelayedExpansion
title ExamProctor - Secure Kiosk Launcher
color 0b

:: =============================================================================
:: EXAMPROCTOR - SECURE STUDENT KIOSK LAUNCHER (v1.0)
:: -----------------------------------------------------------------------------
:: Enterprise Workstation Lockdown & Kiosk Execution Engine
:: =============================================================================

set "SERVER_URL=__SERVER_URL__"
set "LAB_ID=__LAB_ID__"
set "ROLL=__ROLL__"
set "SLOT_ID=__SLOT_ID__"
set "AGENT_KEY=__AGENT_KEY__"

set "KEEP_LAB_FILES=0"
if /i "%UAI_KEEP_LAB_FILES%"=="1" set "KEEP_LAB_FILES=1"
if exist "%~dp0KEEP_LAB_FILES.flag" set "KEEP_LAB_FILES=1"
for %%A in (%*) do (
    if /i "%%~A"=="--keep-files" set "KEEP_LAB_FILES=1"
    if /i "%%~A"=="--lab-mode" set "KEEP_LAB_FILES=1"
)
if "%SERVER_URL:~0,2%"=="__" set "SERVER_URL=http://localhost:8080/"
if "%LAB_ID:~0,2%"=="__" set "LAB_ID="
if "%ROLL:~0,2%"=="__" set "ROLL="
if "%SLOT_ID:~0,2%"=="__" set "SLOT_ID="
if "%AGENT_KEY:~0,2%"=="__" set "AGENT_KEY="
for %%A in (%*) do (
    if /i not "%%~A"=="--elevated" if /i not "%%~A"=="--keep-files" if /i not "%%~A"=="--lab-mode" (
        set "SERVER_URL=%%~A"
    )
)
if not "%~1"=="" if /i not "%~1"=="--keep-files" if /i not "%~1"=="--lab-mode" if /i not "%~1"=="--elevated" set "SERVER_URL=%~1"
if /i not "%SERVER_URL:~0,7%"=="http://" if /i not "%SERVER_URL:~0,8%"=="https://" set "SERVER_URL=http://%SERVER_URL%"
if not "%SERVER_URL:~-1%"=="/" set "SERVER_URL=%SERVER_URL%/"

:: ---- 1. Administrator elevation ---------------------------------------------
net session >nul 2>&1
if %errorLevel% equ 0 goto :is_elevated
set "ELEV_BATCH=%~f0"
set "ELEV_ARGS=%*"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "if ($env:ELEV_ARGS -match '(^|\s)--elevated(\s|$)') { exit 2 }; exit 0" >nul 2>&1
if %errorLevel% equ 2 goto :elevation_failed
echo [ELEVATION] Administrator rights are required to lock this workstation...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { $q = [char]34; $p = $env:ELEV_BATCH; $a = ($env:ELEV_ARGS -replace '(^|\s)--elevated(\s|$)', ' ').Trim(); $inner = if ($a) { $q + $p + $q + ' ' + $a + ' --elevated' } else { $q + $p + $q + ' --elevated' }; $c = $q + $inner + $q; Start-Process -FilePath cmd.exe -ArgumentList @('/c', $c) -Verb RunAs } catch { exit 1 }"
if %errorLevel% equ 0 exit /b 0
:elevation_failed
echo.
echo [ERROR] Administrator rights were not granted. Cannot start locked kiosk.
echo Please right-click this launcher and choose "Run as administrator".
echo.
pause
exit /b 1
:is_elevated
set "SELF_BAT=%~f0"
set "SELF_DIR=%~dp0"
cd /d "%SELF_DIR%"
setlocal EnableExtensions EnableDelayedExpansion

:: ---- 1b. Suspend Chrome Remote Desktop background service during exam --------
sc stop chromoting >nul 2>&1
sc config chromoting start= disabled >nul 2>&1
net stop "Chrome Remote Desktop Service" >nul 2>&1
taskkill /F /IM remoting_host.exe >nul 2>&1
taskkill /F /IM remoting-me2me-host.exe >nul 2>&1

:: ---- 1c. Server IP configuration (Prompts only if SERVER_URL is still localhost)
if "%SERVER_URL%"=="http://localhost:8080/" (
    echo.
    echo ===============================================================================
    echo   EXAMPROCTOR - SERVER CONNECTION SETUP
    echo ===============================================================================
    echo   Default Server: %SERVER_URL%
    set "INPUT_IP="
    set /p "INPUT_IP=Enter Exam Server IP (e.g. 10.0.22.246 or press Enter to keep default): "
    if defined INPUT_IP (
        set "SERVER_URL=!INPUT_IP!"
        if /i not "!SERVER_URL:~0,7!"=="http://" if /i not "!SERVER_URL:~0,8!"=="https://" set "SERVER_URL=http://!SERVER_URL!"
        powershell -NoProfile -Command "if ($env:SERVER_URL -match ':[0-9]') { exit 0 } else { exit 1 }" >nul 2>&1 || (
            if /i "!SERVER_URL:~0,8!"=="https://" (
                if not "!SERVER_URL:~-1!"=="/" set "SERVER_URL=!SERVER_URL!/"
            ) else (
                set "PROBED_PORT="
                for /f "usebackq tokens=*" %%P in (`powershell -NoProfile -Command "try { $u = $env:SERVER_URL.TrimEnd('/'); foreach ($pt in @(':8080', '', ':8000')) { try { $r = Invoke-WebRequest -Uri ($u + $pt + '/api/health') -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop; if ($r.StatusCode -eq 200) { if ($pt -eq '') { '80' } else { $pt.TrimStart(':') }; exit } } catch {} }; '8080' } catch { '8080' }"`) do set "PROBED_PORT=%%P"
                if "!PROBED_PORT!"=="80" (
                    if not "!SERVER_URL:~-1!"=="/" set "SERVER_URL=!SERVER_URL!/"
                ) else (
                    if "!SERVER_URL:~-1!"=="/" set "SERVER_URL=!SERVER_URL:~0,-1!"
                    set "SERVER_URL=!SERVER_URL!:!PROBED_PORT!/"
                )
            )
        )
        if not "!SERVER_URL:~-1!"=="/" set "SERVER_URL=!SERVER_URL!/"
    )
)

:: ---- 1d. Student Firewall Auto-Configuration (Dynamic Target Port) -----------
set "PARSED_PORT=8080"
for /f "usebackq tokens=*" %%P in (`powershell -NoProfile -Command "try { $u = [uri]$env:SERVER_URL; if ($u.Port -gt 0) { $u.Port } elseif ($u.Scheme -eq 'https') { 443 } else { 80 } } catch { 8080 }"`) do set "PARSED_PORT=%%P"
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 80)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8000)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port 8080)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Custom)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port !PARSED_PORT!)" >nul 2>&1
netsh advfirewall firewall delete rule name="ExamProctor - HTTP (Port !PARSED_PORT!)" >nul 2>&1
netsh advfirewall firewall add rule name="ExamProctor - HTTP (Port !PARSED_PORT!)" dir=out action=allow protocol=TCP remoteport=!PARSED_PORT! >nul 2>&1
cls
echo ===============================================================================
echo     ONLINE LAB EXAMINATIONS - SECURE KIOSK
echo ===============================================================================
echo   Server : %SERVER_URL%
if defined ROLL echo   Candidate : %ROLL%   Exam : %LAB_ID%
echo.

if not defined ProgramData set "ProgramData=%SystemDrive%\ProgramData"
set "STATE_DIR=%ProgramData%\ExamProctor"
set "PROFILE_DIR=%STATE_DIR%\kiosk_profile"
if not exist "%STATE_DIR%" mkdir "%STATE_DIR%" >nul 2>&1

:: ---- 2. Security agent initialization ---------------------------------------
set "AGENT_CMD="
set "CA_FROM_BUNDLE=0"
if exist "%~dp0server_ca.crt" (
    set "CA_FROM_BUNDLE=1"
    certutil -addstore -f Root "%~dp0server_ca.crt" >nul 2>&1
    copy /y "%~dp0server_ca.crt" "%STATE_DIR%\server_ca.crt" >nul 2>&1
)
if /i "%SERVER_URL:~0,8%"=="https://" if not exist "%STATE_DIR%\server_ca.crt" (
    curl -s -f -k "%SERVER_URL%api/kiosk/server_ca.crt" -o "%STATE_DIR%\server_ca.crt" >nul 2>&1
    if exist "%STATE_DIR%\server_ca.crt" (
        for %%C in ("%STATE_DIR%\server_ca.crt") do if %%~zC gtr 64 (
            powershell -NoProfile -Command "$h = (Get-FileHash -Algorithm SHA256 -LiteralPath ($env:STATE_DIR + '\server_ca.crt')).Hash; Write-Host '[TLS] Downloaded server CA SHA-256:' $h -ForegroundColor Yellow"
            if /i "%UAI_TRUST_FETCHED_CA%"=="1" (
                certutil -addstore -f Root "%STATE_DIR%\server_ca.crt" >nul 2>&1
            ) else (
                set "TRUST_CA_RESP="
                set /p "TRUST_CA_RESP=Install this server CA into Windows Root store for Chrome? [y/N]: "
                if /i "!TRUST_CA_RESP!"=="Y" certutil -addstore -f Root "%STATE_DIR%\server_ca.crt" >nul 2>&1
            )
        ) else (
            del /q "%STATE_DIR%\server_ca.crt" >nul 2>&1
        )
    )
)
set "CURL_CA_FLAG="
if exist "%STATE_DIR%\server_ca.crt" set "CURL_CA_FLAG=--cacert "%STATE_DIR%\server_ca.crt""
if not defined CURL_CA_FLAG if exist "%~dp0server_ca.crt" set "CURL_CA_FLAG=--cacert "%~dp0server_ca.crt""
if /i "%SERVER_URL:~0,7%"=="http://" set "CURL_CA_FLAG="

echo [SETUP] Verifying security agent binary...
if exist "%~dp0client_agent\dist\exam_proctor_agent.exe" (
    copy /y "%~dp0client_agent\dist\exam_proctor_agent.exe" "%STATE_DIR%\exam_proctor_agent.exe" >nul
) else if exist "%~dp0exam_proctor_agent.exe" (
    copy /y "%~dp0exam_proctor_agent.exe" "%STATE_DIR%\exam_proctor_agent.exe" >nul
) else (
    del /q "%STATE_DIR%\exam_proctor_agent.exe" >nul 2>&1
    curl -s -f %CURL_CA_FLAG% "%SERVER_URL%api/kiosk/exam_proctor_agent.exe" -o "%STATE_DIR%\exam_proctor_agent.exe"
)
if exist "%~dp0RESTORE_STUDENT_LAPTOP.bat" (
    copy /y "%~dp0RESTORE_STUDENT_LAPTOP.bat" "%STATE_DIR%\RESTORE_STUDENT_LAPTOP.bat" >nul 2>&1
    if not exist "%ProgramData%\UAIExam" mkdir "%ProgramData%\UAIExam" 2>nul
    copy /y "%~dp0RESTORE_STUDENT_LAPTOP.bat" "%ProgramData%\UAIExam\RESTORE_STUDENT_LAPTOP.bat" >nul 2>&1
)
set "AGENT_EXE_PATH=%STATE_DIR%\exam_proctor_agent.exe"
if exist "%AGENT_EXE_PATH%" for %%F in ("%AGENT_EXE_PATH%") do if %%~zF gtr 1000000 set "AGENT_CMD="%AGENT_EXE_PATH%""
if not defined AGENT_CMD if exist "%~dp0proctor_agent.py" (
    python -c "import sys" >nul 2>&1 && set "AGENT_CMD=python "%~dp0proctor_agent.py""
)
if not defined AGENT_CMD if exist "%~dp0client_agent\proctor_agent.py" (
    python -c "import sys" >nul 2>&1 && set "AGENT_CMD=python "%~dp0client_agent\proctor_agent.py""
)
if not defined AGENT_CMD (
    echo [ERROR] The Exam Proctor Agent binary could not be verified.
    echo Please ensure the entire ZIP file was extracted or contact your invigilator.
    pause
    goto :early_abort
)
:agent_ready

set "REMOTE_HINT="
set "VM_HINT="
if exist "%STATE_DIR%\preflight_check.txt" del /q "%STATE_DIR%\preflight_check.txt" >nul 2>&1
cmd /c %AGENT_CMD% --preflight-check > "%STATE_DIR%\preflight_check.txt" 2>nul
set "PREFLIGHT_EC=!errorLevel!"
if exist "%STATE_DIR%\preflight_check.txt" (
    if "!PREFLIGHT_EC!"=="43" (
        set /p REMOTE_HINT=<"%STATE_DIR%\preflight_check.txt"
    ) else if "!PREFLIGHT_EC!"=="42" (
        set /p VM_HINT=<"%STATE_DIR%\preflight_check.txt"
    ) else (
        set /p _PRE_LINE=<"%STATE_DIR%\preflight_check.txt"
        if defined _PRE_LINE (
            echo !_PRE_LINE! | findstr /I "Remote RDP TeamViewer AnyDesk VNC RustDesk Parsec Splashtop" >nul && (
                set "REMOTE_HINT=!_PRE_LINE!"
            ) || (
                set "VM_HINT=!_PRE_LINE!"
            )
        )
    )
    del /q "%STATE_DIR%\preflight_check.txt" >nul 2>&1
)
if defined REMOTE_HINT (
    color 0c
    echo.
    echo ===============================================================================
    echo   [SECURITY BLOCK] REMOTE DESKTOP SESSION PROHIBITED
    echo ===============================================================================
    echo   Detected session: !REMOTE_HINT!
    echo   Examinations must be taken directly on the physical console display.
    echo ===============================================================================
    pause
    goto :early_abort
)

if not defined ROLL (
    set /p "LAB_ID=Exam Lab ID (e.g. UAI-2026-CS101): "
    set /p "ROLL=Your Roll Number: "
)

if not defined AGENT_KEY (
    set "REG_TRIES=0"
    goto :register
)
goto :registered

:register
set /a REG_TRIES+=1
set "ENTRY_PW="
set /p "ENTRY_PW=Exam entry password (announced by invigilator): "
set "REG_RESULT="
set "REG_ERR_CODE=0"
set "REG_ERR_MSG="
for /f "usebackq tokens=1,2,3 delims=|" %%A in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $b = @{exam_lab_id=$env:LAB_ID; entry_password=$env:ENTRY_PW; roll_number=$env:ROLL; vm_hint=$env:VM_HINT} | ConvertTo-Json; $r = Invoke-RestMethod -Method Post -Uri ($env:SERVER_URL + 'api/agent/register') -ContentType 'application/json' -Body $b -TimeoutSec 15; Write-Output ($r.slot_id + '|' + $r.agent_key + '|' + $r.roll_number) } catch { $code = '0'; $msg = ''; try { if ($_.Exception.Response) { $code = [string][int]$_.Exception.Response.StatusCode; $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream()); $raw = $sr.ReadToEnd(); $sr.Close(); $j = $raw | ConvertFrom-Json -ErrorAction SilentlyContinue; if ($j.detail) { $msg = [string]$j.detail } else { $msg = $raw } } } catch {}; Write-Output ('ERR|' + $code + '|' + ($msg -replace '[\r\n\|]', ' ')) }"`) do (
    if "%%A"=="ERR" (
        set "REG_ERR_CODE=%%B"
        set "REG_ERR_MSG=%%C"
    ) else (
        set "SLOT_ID=%%A" & set "AGENT_KEY=%%B" & set "ROLL=%%C" & set "REG_RESULT=ok"
    )
)
set "ENTRY_PW="
if "%REG_ERR_CODE%"=="403" (
    powershell -NoProfile -Command "if ($env:REG_ERR_MSG -match 'Virtual') { exit 0 } else { exit 1 }" >nul 2>&1 && (
        echo.
        echo ===============================================================================
        echo   [SECURITY BLOCK] VIRTUAL MACHINE ENVIRONMENT DETECTED
        echo ===============================================================================
        echo   !REG_ERR_MSG!
        echo ===============================================================================
        pause
        goto :early_abort
    )
)
if not defined REG_RESULT (
    echo [AGENT] Registration failed - invalid Lab ID, roll number, entry password, or exam inactive.
    if !REG_TRIES! lss 5 goto :register
    echo [ERROR] Maximum registration attempts exceeded. Call invigilator.
    pause
    goto :early_abort
)
echo [AGENT] Registered successfully for examination.

:registered
if defined VM_HINT (
    set "BLOCK_VM=1"
    if defined SLOT_ID (
        for /f "usebackq tokens=*" %%V in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $p = Invoke-RestMethod -Method Get -Uri ($env:SERVER_URL + 'api/public/vm-policy?slot_id=' + [uri]::EscapeDataString($env:SLOT_ID)) -TimeoutSec 5; if ($p.block_vm -eq $false) { '0' } else { '1' } } catch { '1' }"`) do set "BLOCK_VM=%%V"
    )
    if "!BLOCK_VM!"=="1" (
        color 0c
        echo.
        echo ===============================================================================
        echo   [SECURITY BLOCK] VIRTUAL MACHINE PROHIBITED FOR EXAMINATION
        echo ===============================================================================
        echo   Detected environment: !VM_HINT!
        echo   Examinations must be taken directly on your physical computer's host OS.
        echo   Please close this VM and launch the exam directly from your physical laptop.
        echo ===============================================================================
        pause
        goto :early_abort
    )
)
del /q "%STATE_DIR%\finished_%ROLL%.flag" >nul 2>&1
del /q "%STATE_DIR%\finished*.flag" >nul 2>&1
del /q "%ProgramData%\ExamProctor\finished*.flag" >nul 2>&1
del /q "%ProgramData%\UAIExam\finished*.flag" >nul 2>&1
del /q "%USERPROFILE%\.uai_exam\finished*.flag" >nul 2>&1

:: ---- 3. Close prohibited applications BEFORE launching kiosk or hiding shell ---
echo [SECURITY] Terminating unauthorized background applications...
for %%S in (chromoting spacedeskService TeamViewer AnyDesk RustDesk SplashtopRemoteService SunloginService ToDesk_Service AweSunService DeskInService uvnc_service tvnserver winvnc4 nxservice UltraViewerService ASUSAppService ArmouryCrateService ArmouryCrateControlInterface AWCCService HpOmenCap) do (
    sc stop %%S >nul 2>&1
)
if defined AGENT_CMD (
    %AGENT_CMD% --preclean >nul 2>&1
)
for %%P in (chrome.exe msedge.exe firefox.exe brave.exe opera.exe opera_gx.exe vivaldi.exe zen.exe thorium.exe duckduckgo.exe discord.exe discordptb.exe telegram.exe whatsapp.exe whatsapp.root.exe whatsappdesktop.exe whatsapp.service.exe antigravity.exe antigravity-browser.exe agy.exe slack.exe teams.exe ms-teams.exe msteams.exe zoom.exe skype.exe anydesk.exe teamviewer.exe rustdesk.exe obs64.exe obs.exe code.exe cursor.exe windsurf.exe chatgpt.exe claude.exe notepad++.exe pycharm64.exe idea64.exe taskmgr.exe cluely.exe ollama.exe lmstudio.exe copilot.exe gemini.exe perplexity.exe deepseek.exe grok.exe kimi.exe autohotkey.exe ahk.exe wireshark.exe fiddler.exe git-bash.exe mintty.exe comet.exe snippingtool.exe sharex.exe mstsc.exe todesk.exe wsl.exe vmware.exe virtualbox.exe cheatengine.exe cheatengine-x86_64.exe docker.exe dockerd.exe kiro.exe cherrystudio.exe warp.exe interviewcoder.exe finalroundai.exe fsquirt.exe ngrok.exe cloudflared.exe dnspy.exe ilspy.exe outlook.exe olk.exe hxoutlook.exe igcc.exe intelgraphicscommandcenter.exe cptoolhost.exe igfxtray.exe gcctranslator.exe OmenCommandCenter.exe OmenGamingHub.exe OmenCap.exe OmenCommandCenterBackground.exe HPSystemEventUtilityHost.exe HPSystemEventUtility.exe ArmouryCrate.exe ArmouryCrate.Service.exe ArmouryCrate.UserSessionHelper.exe ASUSAppService.exe G-Helper.exe AWCC.exe AWCC.Service.exe AlienwareCommandCenter.exe LenovoVantage.exe LenovoLegionToolkit.exe LenovoHotkeys.exe NitroSense.exe PredatorSense.exe MSICenter.exe DragonCenter.exe RadeonSoftware.exe AMDSoftware.exe remoting_host.exe remoting_desktop.exe remoting_native_messaging_host.exe remoting_user_session.exe chrome_remote_desktop_host.exe spacedesk.exe spacedeskservice.exe spacedeskservicetray.exe duetdisplay.exe duet.exe deskreen.exe airdroid.exe airdroidcast.exe apowermirror.exe letsview.exe mirroring360.exe mirroring360sender.exe airserver.exe reflector.exe reflector4.exe lonelyscreen.exe anymiro.exe scrcpy.exe scrcpy-noconsole.exe qtscrcpy.exe guiscrcpy.exe vysor.exe superdisplay.exe superdisplayservice.exe xdisplay.exe idisplay.exe splashtopwiredxdisplay.exe connectapp.exe miracastviewmodel.exe phoneexperiencehost.exe yourphone.exe yourphoneserver.exe intelunison.exe samsungflow.exe glidex.exe kdeconnectd.exe kdeconnect-app.exe parsec.exe sunshine.exe moonlight.exe awesun.exe sunloginclient.exe deskin.exe splashtop.exe srstreamer.exe dwagent.exe jumpdesktop.exe hoptodesk.exe remotepc.exe zohoassist.exe ultraviewer.exe ultraviewer_service.exe ultraviewer_desktop.exe supremo.exe ammyy.exe nomachine.exe nxplayer.exe tvnserver.exe winvnc.exe SlideToShutDown.exe) do (
    taskkill /F /IM %%P >nul 2>&1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Get-Process -Name '*antigravity*', '*whatsapp*', '*discord*', '*telegram*', '*slack*', '*teams*', '*skype*', '*zoom*', '*cursor*', '*windsurf*', '*cluely*', '*ollama*', '*lmstudio*', '*chatgpt*', '*claude*', '*omen*', '*armoury*', '*awcc*', '*alienware*', '*vantage*', '*nitrosense*', '*predatorsense*', '*msicenter*', '*ultraviewer*', '*remoting*', '*chromoting*', '*spacedesk*', '*airdroid*', '*apowermirror*', '*letsview*', '*scrcpy*', '*vysor*', '*deskreen*', '*superdisplay*', '*mirroring360*', '*airserver*', '*kdeconnect*', '*duet*', '*splashtop*', '*rustdesk*', '*parsec*' -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne $PID } | Stop-Process -Force -ErrorAction SilentlyContinue" >nul 2>&1
if defined AGENT_CMD (
    %AGENT_CMD% --preclean >nul 2>&1
)

:: ---- 4. Workstation and Browser Lockdown Policies ---------------------------
echo [SECURITY] Enforcing strict exam security policies...

:: Strip trailing slash for URL policy whitelist (Chromium strictly forbids wildcards or trailing slashes in path filters)
set "CLEAN_SERVER_URL=%SERVER_URL%"
if "%CLEAN_SERVER_URL:~-1%"=="/" set "CLEAN_SERVER_URL=%CLEAN_SERVER_URL:~0,-1%"
set "SERVER_HOST_PORT="
set "SERVER_HOST_ONLY="
set "SERVER_ORIGIN="
for /f "usebackq tokens=1,2,3 delims=|" %%A in (`powershell -NoProfile -Command "try { $u = [uri]$env:CLEAN_SERVER_URL; $h = $u.Host; $hp = if ($u.IsDefaultPort) { $h } else { if ($h -match ':') { '[' + $h + ']:' + $u.Port } else { $h + ':' + $u.Port } }; $org = $u.Scheme + '://' + $hp; Write-Output ($hp + '|' + $h + '|' + $org) } catch { $s = $env:CLEAN_SERVER_URL -replace '^(?i)https?://',''; $s = ($s -split '/')[0]; $h = ($s -split ':')[0]; Write-Output ($s + '|' + $h + '|http://' + $s) }"`) do (
    set "SERVER_HOST_PORT=%%A"
    set "SERVER_HOST_ONLY=%%B"
    set "SERVER_ORIGIN=%%C"
)
if not defined SERVER_HOST_PORT set "SERVER_HOST_PORT=localhost:8080"
if not defined SERVER_HOST_ONLY set "SERVER_HOST_ONLY=localhost"
if not defined SERVER_ORIGIN set "SERVER_ORIGIN=http://!SERVER_HOST_PORT!"
set "ALLOW_LOCAL_LOOPBACK=0"
if /i "%SERVER_HOST_ONLY%"=="localhost" set "ALLOW_LOCAL_LOOPBACK=1"
if /i "%SERVER_HOST_ONLY%"=="127.0.0.1" set "ALLOW_LOCAL_LOOPBACK=1"
if /i "%SERVER_HOST_ONLY%"=="::1" set "ALLOW_LOCAL_LOOPBACK=1"

:: Chrome Policies (HKLM and HKCU)
for %%R in ("HKLM\SOFTWARE\Policies\Google\Chrome" "HKCU\SOFTWARE\Policies\Google\Chrome") do (
    reg add %%R /v DeveloperToolsAvailability /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v PrintingEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v BrowserGuestModeEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v IncognitoModeAvailability /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v GenAiDefaultSettings /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v GeminiSettings /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v AIModeSettings /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v HelpMeWriteSettings /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v TabOrganizerSettings /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v CreateThemesSettings /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v AutofillPredictionImprovements /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v LensOverlaySettings /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v SearchSuggestEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v DefaultSearchProviderEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v TranslateEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v PasswordManagerEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v AutofillAddressEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v AutofillCreditCardEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v HardwareAccelerationModeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v DefaultPopupsSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v DefaultClipboardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v BookmarkBarEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v EditBookmarksEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v PromptForDownloadLocation /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v DefaultWebBluetoothGuardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v DefaultWebUsbGuardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v VideoCaptureAllowed /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v AudioCaptureAllowed /t REG_DWORD /d 1 /f >nul 2>&1
    reg delete %%R\VideoCaptureAllowedUrls /f >nul 2>&1
    reg add %%R\VideoCaptureAllowedUrls /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R\VideoCaptureAllowedUrls /v 2 /t REG_SZ /d "!SERVER_ORIGIN!/*" /f >nul 2>&1
    reg delete %%R\AudioCaptureAllowedUrls /f >nul 2>&1
    reg add %%R\AudioCaptureAllowedUrls /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R\AudioCaptureAllowedUrls /v 2 /t REG_SZ /d "!SERVER_ORIGIN!/*" /f >nul 2>&1
    reg delete %%R\OverrideSecurityRestrictionsOnInsecureOrigin /f >nul 2>&1
    reg add %%R\OverrideSecurityRestrictionsOnInsecureOrigin /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R /v ScreenCaptureAllowed /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v TaskManagerEndProcessEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R\ExtensionInstallBlocklist /v 1 /t REG_SZ /d "*" /f >nul 2>&1
    reg add %%R\URLBlocklist /v 1 /t REG_SZ /d "*" /f >nul 2>&1
    reg delete %%R\URLAllowlist /f >nul 2>&1
    reg add %%R\URLAllowlist /v 1 /t REG_SZ /d "!CLEAN_SERVER_URL!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 2 /t REG_SZ /d "!CLEAN_SERVER_URL!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 3 /t REG_SZ /d "*://!SERVER_HOST_PORT!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 4 /t REG_SZ /d "!SERVER_HOST_PORT!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 5 /t REG_SZ /d "*://!SERVER_HOST_ONLY!:*/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 6 /t REG_SZ /d "*://!SERVER_HOST_ONLY!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 7 /t REG_SZ /d "!SERVER_HOST_ONLY!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 8 /t REG_SZ /d "blob:*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 9 /t REG_SZ /d "data:*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 10 /t REG_SZ /d "chrome-error://*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 11 /t REG_SZ /d "chrome://net-error" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 12 /t REG_SZ /d "chrome-search://*" /f >nul 2>&1
    if "!ALLOW_LOCAL_LOOPBACK!"=="1" (
        reg add %%R\URLAllowlist /v 13 /t REG_SZ /d "*://localhost:*/*" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 14 /t REG_SZ /d "*://127.0.0.1:*/*" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 15 /t REG_SZ /d "localhost" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 16 /t REG_SZ /d "127.0.0.1" /f >nul 2>&1
    )
)

:: Edge Policies (HKLM and HKCU)
for %%R in ("HKLM\SOFTWARE\Policies\Microsoft\Edge" "HKCU\SOFTWARE\Policies\Microsoft\Edge") do (
    reg add %%R /v DeveloperToolsAvailability /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v PrintingEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v BrowserGuestModeEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v InPrivateModeAvailability /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v HubsSidebarEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v CopilotPageContext /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v EdgeCopilotEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v EdgeEntraCopilotPageContext /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ShowAIPromoBadge /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v SearchContextEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v WebWidgetAllowed /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v DiscoverPageContextEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ComposeInlineEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v SearchSuggestEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v DefaultSearchProviderEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v TranslateEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v PasswordManagerEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v AutofillAddressEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v AutofillCreditCardEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v HardwareAccelerationModeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v DefaultPopupsSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v DefaultClipboardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v BookmarkBarEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v EditBookmarksEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v PromptForDownloadLocation /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v DefaultWebBluetoothGuardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v DefaultWebUsbGuardSetting /t REG_DWORD /d 2 /f >nul 2>&1
    reg add %%R /v VideoCaptureAllowed /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v AudioCaptureAllowed /t REG_DWORD /d 1 /f >nul 2>&1
    reg delete %%R\VideoCaptureAllowedUrls /f >nul 2>&1
    reg add %%R\VideoCaptureAllowedUrls /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R\VideoCaptureAllowedUrls /v 2 /t REG_SZ /d "!SERVER_ORIGIN!/*" /f >nul 2>&1
    reg delete %%R\AudioCaptureAllowedUrls /f >nul 2>&1
    reg add %%R\AudioCaptureAllowedUrls /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R\AudioCaptureAllowedUrls /v 2 /t REG_SZ /d "!SERVER_ORIGIN!/*" /f >nul 2>&1
    reg delete %%R\OverrideSecurityRestrictionsOnInsecureOrigin /f >nul 2>&1
    reg add %%R\OverrideSecurityRestrictionsOnInsecureOrigin /v 1 /t REG_SZ /d "!SERVER_ORIGIN!" /f >nul 2>&1
    reg add %%R /v ScreenCaptureAllowed /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v TaskManagerEndProcessEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v SmartScreenEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v PreventSmartScreenPrompt /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R\ExtensionInstallBlocklist /v 1 /t REG_SZ /d "*" /f >nul 2>&1
    reg add %%R\URLBlocklist /v 1 /t REG_SZ /d "*" /f >nul 2>&1
    reg delete %%R\URLAllowlist /f >nul 2>&1
    reg add %%R\URLAllowlist /v 1 /t REG_SZ /d "!CLEAN_SERVER_URL!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 2 /t REG_SZ /d "!CLEAN_SERVER_URL!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 3 /t REG_SZ /d "*://!SERVER_HOST_PORT!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 4 /t REG_SZ /d "!SERVER_HOST_PORT!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 5 /t REG_SZ /d "*://!SERVER_HOST_ONLY!:*/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 6 /t REG_SZ /d "*://!SERVER_HOST_ONLY!/*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 7 /t REG_SZ /d "!SERVER_HOST_ONLY!" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 8 /t REG_SZ /d "blob:*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 9 /t REG_SZ /d "data:*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 10 /t REG_SZ /d "edge://net-error" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 11 /t REG_SZ /d "chrome://net-error" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 12 /t REG_SZ /d "edge-error://*" /f >nul 2>&1
    reg add %%R\URLAllowlist /v 13 /t REG_SZ /d "chrome-error://*" /f >nul 2>&1
    if "!ALLOW_LOCAL_LOOPBACK!"=="1" (
        reg add %%R\URLAllowlist /v 14 /t REG_SZ /d "*://localhost:*/*" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 15 /t REG_SZ /d "*://127.0.0.1:*/*" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 16 /t REG_SZ /d "localhost" /f >nul 2>&1
        reg add %%R\URLAllowlist /v 17 /t REG_SZ /d "127.0.0.1" /f >nul 2>&1
    )
)

:: System Lockdown: Task Manager, Lock Workstation, Change Password, Regedit, Switch User, Logoff (HKLM, HKCU, HKU)
:: Set a fail-safe RunOnce key: if laptop crashes or powers off, Windows automatically restores upon next login
if exist "%ProgramData%\UAIExam\RESTORE_STUDENT_LAPTOP.bat" (
    set "CRASH_RESTORE_CMD=cmd.exe /c \"\"%ProgramData%\UAIExam\RESTORE_STUDENT_LAPTOP.bat\" --crash-recovery\""
) else if exist "%STATE_DIR%\RESTORE_STUDENT_LAPTOP.bat" (
    set "CRASH_RESTORE_CMD=cmd.exe /c \"\"%STATE_DIR%\RESTORE_STUDENT_LAPTOP.bat\" --crash-recovery\""
) else (
    set "CRASH_RESTORE_CMD=cmd.exe /c \"\"%~dp0RESTORE_STUDENT_LAPTOP.bat\" --crash-recovery\""
)
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /t REG_SZ /d "!CRASH_RESTORE_CMD!" /f >nul 2>&1

reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v HideFastUserSwitching /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /t REG_DWORD /d 1 /f >nul 2>&1

reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 0 /f >nul 2>&1

:: Accessibility Shortcuts Lockdown (Prevent popup dialogs during exam)
if not exist "%STATE_DIR%\orig_accessibility.reg" (
    reg export "HKCU\Control Panel\Accessibility" "%STATE_DIR%\orig_accessibility.reg" /y >nul 2>&1
)
reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1

:: Multi-finger Trackpad Gestures and Edge Swipes Lockdown (Blocks 3/4 finger window/tab switching)
if not exist "%STATE_DIR%\orig_touchpad.reg" (
    reg export "HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "%STATE_DIR%\orig_touchpad.reg" /y >nul 2>&1
)
if not exist "%STATE_DIR%\orig_touchpad_hklm.reg" (
    reg export "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "%STATE_DIR%\orig_touchpad_hklm.reg" /y >nul 2>&1
)
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 0 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideHorzAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideVertAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSlideHorzAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSlideVertAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerTapAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerHorzAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerUpAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerDownAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerHorzAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerUpAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerDownAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v EnableEdgy /t REG_DWORD /d 0 /f >nul 2>&1
)
:: ELAN SmartPad (ETDCtrl.exe) Multi-Finger Gestures Lockdown (HKCU and HKLM)
for %%R in ("HKCU\Software\Elantech\SmartPad" "HKCU\Software\Elantech\Gesture" "HKLM\Software\Elantech\SmartPad" "HKLM\Software\Elantech\Gesture") do (
    reg add %%R /v ThreeFinger_Swipe_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFinger_Tap_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerMove_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFinger_Swipe_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFinger_Tap_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerMove_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v Edge_Swipe_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v Mag_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v SwitchWindow_Enable /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ShowDesktop_Enable /t REG_DWORD /d 0 /f >nul 2>&1
)
:: Synaptics Touchpad Gestures Lockdown (HKCU and HKLM)
for %%R in ("HKCU\Software\Synaptics\SynTP\Defaults" "HKCU\Software\Synaptics\SynTPEnh" "HKLM\Software\Synaptics\SynTP\Defaults" "HKLM\Software\Synaptics\SynTPEnh") do (
    reg add %%R /v 3FingerGestures /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v 4FingerGestures /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v 3FingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v 4FingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v MultiFingerGestures /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerAction /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerAction /t REG_DWORD /d 0 /f >nul 2>&1
)
:: ALPS Touchpad Gestures Lockdown (HKCU and HKLM)
for %%R in ("HKCU\Software\Alps\Apoint\Gesture" "HKCU\Software\Alps\Apoint" "HKLM\Software\Alps\Apoint\Gesture" "HKLM\Software\Alps\Apoint") do (
    reg add %%R /v ThreeFingerGesture /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerGesture /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v MultiFingerEnable /t REG_DWORD /d 0 /f >nul 2>&1
)
:: ASUS Smart Gesture Lockdown (HKCU and HKLM)
for %%R in ("HKCU\Software\ASUS\ASUS Smart Gesture" "HKLM\Software\ASUS\ASUS Smart Gesture") do (
    reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v ThreeFingerTap /t REG_DWORD /d 0 /f >nul 2>&1
    reg add %%R /v FourFingerTap /t REG_DWORD /d 0 /f >nul 2>&1
)
reg add "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /t REG_DWORD /d 1 /f >nul 2>&1
:: Note: Do not taskkill ETDCtrl.exe or SynTPEnh.exe (driver stability)

:: Enforce across all loaded user profiles in HKU (supports standard-user UAC elevation)
for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        set "SID_SAFE=%%~nxS"
        if not "!SID_SAFE!"=="" if /i not "!SID_SAFE!"==".DEFAULT" (
            if not exist "%STATE_DIR%\orig_acc_!SID_SAFE!.reg" reg export "%%S\Control Panel\Accessibility" "%STATE_DIR%\orig_acc_!SID_SAFE!.reg" /y >nul 2>&1
            if not exist "%STATE_DIR%\orig_tp_!SID_SAFE!.reg" reg export "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "%STATE_DIR%\orig_tp_!SID_SAFE!.reg" /y >nul 2>&1
        )
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /t REG_SZ /d "!CRASH_RESTORE_CMD!" /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 0 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideEnabled /t REG_DWORD /d 0 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideEnabled /t REG_DWORD /d 0 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerTapEnabled /t REG_DWORD /d 0 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerTapEnabled /t REG_DWORD /d 0 /f >nul 2>&1
        reg add "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /t REG_DWORD /d 0 /f >nul 2>&1
    )
)

:: Refresh Windows Explorer gesture table and broadcast touchpad policy changes immediately
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfoW(int uAction, int uParam, ref uint lpvParam, int fuWinIni);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Gesture -PassThru; [uint32]$gv = 0; [void]$w::SystemParametersInfoW(0x201B, 0, [ref]$gv, 3); $res = [IntPtr]::Zero; foreach ($p in @('PrecisionTouchPad', 'TouchGestureSetting', 'Policy', 'Environment', '')) { [void]$w::SendMessageTimeout([IntPtr]0xffff, 0x001a, [IntPtr]::Zero, $p, 2, 250, [ref]$res) } } catch {}" >nul 2>&1

:: Defer explorer.exe termination until Chrome kiosk window renders so hybrid-GPU laptops (HP Victus/OMEN) never get stuck on a black screen.
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 0 /f >nul 2>&1

:: ---- 4b. Bluetooth Radio & Audio Endpoint Lockdown --------------------------
:: 1. Disable Bluetooth hardware radio adapter so no wireless headphones can connect
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Bluetooth|Radio|Adapter|Wireless' -and $_.InstanceId -notlike '*BTHENUM*' } | Disable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

:: 2. Stop Windows Bluetooth Support Service
net stop bthserv /y >nul 2>&1

:: 3. Disable all Bluetooth audio device endpoints (boAt, AirPods, Buds, etc.) and 3.5mm jack earphones
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds|boAt|Rockerz|Wireless|Bluetooth' -or $_.InstanceId -like '*BTHENUM*' -or $_.InstanceId -like '*BTHLE*' } | Disable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

:start_agent
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
taskkill /F /IM exam_proctor_agent.exe >nul 2>&1
echo [AGENT] Initializing proctoring agent and keyboard hooks...
set "AGENT_EXTRA_ARGS="
if exist "%STATE_DIR%\server_ca.crt" set "AGENT_EXTRA_ARGS=--ca-cert "%STATE_DIR%\server_ca.crt""
if not defined AGENT_EXTRA_ARGS if exist "%~dp0server_ca.crt" set "AGENT_EXTRA_ARGS=--ca-cert "%~dp0server_ca.crt""
if /i "%SERVER_URL:~0,7%"=="http://" set "AGENT_EXTRA_ARGS="
set "EXAM_LAUNCHER_HANDLES_RESTORE=1"
set "UAI_FINISH_TOKEN=FIN_%RANDOM%_%RANDOM%_%RANDOM%"
start "" %AGENT_CMD% --server "%SERVER_URL%" --roll "%ROLL%" --slot "%SLOT_ID%" --key "%AGENT_KEY%" --state-dir "%STATE_DIR%" %AGENT_EXTRA_ARGS%
timeout /t 2 >nul
powershell -NoProfile -Command "$a = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'exam_proctor_agent.exe' -or $_.Name -eq 'uai_proctor_agent.exe' -or ($_.CommandLine -and $_.CommandLine.ToLower().Contains('proctor_agent.py')) }; if ($a) { exit 0 } else { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Security agent exited unexpectedly on startup. Aborting launch without deleting installer files.
    set "PRESERVE_INSTALLER=1"
    pause
    goto :cleanup
)

:: ---- 6. Locate Google Chrome Browser ----------------------------------------
set "BROWSER="
for %%B in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
    if not defined BROWSER if exist %%B set "BROWSER=%%~B"
)
if not defined BROWSER (
    for /f "tokens=*" %%E in ('where chrome 2^>nul') do if not defined BROWSER if exist "%%~E" set "BROWSER=%%~E"
)
if not defined BROWSER (
    echo.
    echo ===============================================================================
    echo [ERROR] Google Chrome is required to run the secure examination kiosk.
    echo         Microsoft Edge, Opera, and other browsers are not permitted for security.
    echo         Please install Google Chrome and re-run this launcher.
    echo ===============================================================================
    echo.
    set "PRESERVE_INSTALLER=1"
    pause
    goto :cleanup
)

set "KIOSK_URL=%SERVER_URL%?kiosk=1&lab=%LAB_ID%&roll=%ROLL%"
set /a LAUNCHES=0

:launch
set /a LAUNCHES+=1
if !LAUNCHES! equ 1 if exist "%PROFILE_DIR%" rmdir /s /q "%PROFILE_DIR%" >nul 2>&1
echo [KIOSK] Launching locked examination display (attempt !LAUNCHES!)...
start "" "%BROWSER%" --kiosk --user-data-dir="%PROFILE_DIR%" --no-first-run --no-default-browser-check --disable-extensions --disable-sync --disable-translate --disable-print-preview --disable-search-engine-choice-screen --no-experiments --disable-infobars --disable-notifications --disable-hang-monitor --disable-prompt-on-repost --autoplay-policy=no-user-gesture-required --unsafely-treat-insecure-origin-as-secure="!SERVER_ORIGIN!" --use-fake-ui-for-media-stream --disable-gpu-compositing --disable-gpu-sandbox --disable-features=Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation,CalculateNativeWinOcclusion,EdgeSidebar,msEdgeSidebarV2,Copilot,OptimizationGuideModelDownloading,Compose,LensOverlay,SidePanel,SidePanelPinning,CustomizeChromeSidePanel,ReadAnything,SearchEngineChoiceScreen,ChromeLabs,MediaRouter,GlobalMediaControls,PrivacySandboxSettings4,EdgeContextClues,EdgeDesigner,EdgeImageCreator --overscroll-history-navigation=0 --disable-pinch --disable-session-crashed-bubble --disable-background-networking --disable-component-update "%KIOSK_URL%"
:: Wait up to 8s for Chrome to open a visible top-level window (prevents hybrid-GPU Victus/Optimus black screen) before removing explorer.exe; fallback to --app --start-fullscreen if --kiosk stays invisible
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$p = $env:PROFILE_DIR.ToLower(); " ^
    "$ok = $false; " ^
    "for ($w = 0; $w -lt 16; $w++) { " ^
    "    $vis = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLower().Contains($p) -and -not ($_.CommandLine -match '--type=') } | ForEach-Object { try { $gp = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($gp -and $gp.MainWindowHandle -ne 0) { $true } } catch {} }; " ^
    "    if ($vis) { $ok = $true; break }; " ^
    "    Start-Sleep -Milliseconds 500 " ^
    "}; " ^
    "if (-not $ok) { exit 1 } else { exit 0 }" >nul 2>&1
if errorlevel 1 (
    echo [KIOSK] Switching to safe fullscreen mode for hybrid graphics compatibility...
    powershell -NoProfile -Command "$p = $env:PROFILE_DIR.ToLower(); Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLower().Contains($p) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1
    timeout /t 1 >nul
    start "" "%BROWSER%" --app="%KIOSK_URL%" --start-fullscreen --start-maximized --user-data-dir="%PROFILE_DIR%" --no-first-run --no-default-browser-check --disable-extensions --disable-sync --disable-gpu --disable-gpu-compositing --disable-features=CalculateNativeWinOcclusion,Translate,OverscrollHistoryNavigation,TouchpadOverscrollHistoryNavigation --autoplay-policy=no-user-gesture-required --unsafely-treat-insecure-origin-as-secure="!SERVER_ORIGIN!" --use-fake-ui-for-media-stream
    timeout /t 2 >nul
)
taskkill /F /IM explorer.exe >nul 2>&1

:: ---- 7. Non-Deadlocking Watchdog Loop ---------------------------------------
:: Polls browser status AND actively monitors for submission flag (finished*.flag).
:: If the candidate submitted, kills the kiosk browser to unlock the profile and exits immediately.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$p = $env:PROFILE_DIR.ToLower(); " ^
    "$ftok = $env:UAI_FINISH_TOKEN; " ^
    "function BrowserRunning { [bool](Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLower().Contains($p) -and -not ($_.CommandLine -match '--type=') }) }; " ^
    "function HasFinishedFlag { " ^
    "    $dirs = @($env:STATE_DIR, (Join-Path $env:ProgramData 'ExamProctor'), (Join-Path $env:ProgramData 'UAIExam'), (Join-Path $env:USERPROFILE '.uai_exam')); " ^
    "    foreach ($d in $dirs) { " ^
    "        if ($d -and (Test-Path -LiteralPath $d)) { " ^
    "            foreach ($f in (Get-ChildItem -Path $d -Filter 'finished*.flag' -ErrorAction SilentlyContinue)) { " ^
    "                if (-not $ftok) { return $true }; " ^
    "                $txt = (Get-Content -LiteralPath $f.FullName -Raw -ErrorAction SilentlyContinue); " ^
    "                if ($txt -and $txt.Contains($ftok)) { return $true }; " ^
    "            } " ^
    "        } " ^
    "    }; " ^
    "    return $false; " ^
    "}; " ^
    "for ($i = 0; $i -lt 15 -and -not (BrowserRunning); $i++) { Start-Sleep 1 }; " ^
    "$loopTicks = 0; " ^
    "while (BrowserRunning) { " ^
    "    $loopTicks++; " ^
    "    $agentAlive = [bool](Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'exam_proctor_agent.exe' -or $_.Name -eq 'uai_proctor_agent.exe' -or ($_.CommandLine -and $_.CommandLine.ToLower().Contains('proctor_agent.py')) }); " ^
    "    $isFinished = HasFinishedFlag; " ^
    "    if ($isFinished -or (-not $agentAlive -and $loopTicks -ge 4)) { " ^
    "        Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'chrome.exe' -and $_.CommandLine -and $_.CommandLine.ToLower().Contains($p) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; " ^
    "        break; " ^
    "    }; " ^
    "    Start-Sleep -Seconds 2; " ^
    "}"

:: Check for verified finished flag across all state directories and confirm with server/agent before any browser relaunch
set "IS_FINISHED=0"
for /f "usebackq tokens=*" %%F in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$ftok = $env:UAI_FINISH_TOKEN; $dirs = @($env:STATE_DIR, (Join-Path $env:ProgramData 'ExamProctor'), (Join-Path $env:ProgramData 'UAIExam'), (Join-Path $env:USERPROFILE '.uai_exam')); function FlagOk { foreach ($d in $dirs) { if ($d -and (Test-Path -LiteralPath $d)) { foreach ($f in (Get-ChildItem -Path $d -Filter 'finished*.flag' -ErrorAction SilentlyContinue)) { $txt = (Get-Content -LiteralPath $f.FullName -Raw -ErrorAction SilentlyContinue); if (-not $ftok -or ($txt -and $txt.Contains($ftok))) { return $true } } } }; return $false }; function AgentUp { [bool](Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'exam_proctor_agent.exe' -or $_.Name -eq 'uai_proctor_agent.exe' -or ($_.CommandLine -and $_.CommandLine.ToLower().Contains('proctor_agent.py')) }) }; $ok = '0'; for ($w = 0; $w -lt 12; $w++) { if (FlagOk) { $ok = '1'; break }; if ($w -eq 0 -and $env:SERVER_URL -and $env:SLOT_ID -and $env:ROLL -and $env:AGENT_KEY) { try { $hb = @{slot_id=$env:SLOT_ID; roll_number=$env:ROLL; agent_key=$env:AGENT_KEY; info=@{}; events=@()} | ConvertTo-Json; $r = Invoke-RestMethod -Method Post -Uri ($env:SERVER_URL + 'api/agent/heartbeat') -ContentType 'application/json' -Body $hb -TimeoutSec 4; if ($r.exam_finished -eq $true -or $r.finished -eq $true -or $r.command -in @('exit','finish','finished','submitted','evacuate') -or $r.status -in @('SUBMITTED','COMPLETED','FINISHED','REMOVED','EVACUATED') -or $r.slot_status -in @('COMPLETED','ARCHIVED','DELETED')) { $ok = '1'; break } } catch {} }; if (-not (AgentUp)) { $ok = '1'; break }; Start-Sleep -Milliseconds 500 }; $ok"`) do set "IS_FINISHED=%%F"
:: If finished flag/server confirmed exit OR if proctor agent process is no longer running, proceed straight to cleanup and restore
if "!IS_FINISHED!"=="0" (
    powershell -NoProfile -Command "$agent = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'exam_proctor_agent.exe' -or $_.Name -eq 'uai_proctor_agent.exe' -or ($_.CommandLine -and $_.CommandLine.ToLower().Contains('proctor_agent.py')) }; if (-not $agent) { exit 0 } else { exit 1 }"
    if errorlevel 1 (
        if !LAUNCHES! lss 6 (
            echo [KIOSK] Exam display was closed unexpectedly while agent is active. Re-launching locked display...
            goto :launch
        ) else (
            echo [ERROR] Browser closed repeatedly. Proceeding to safe restoration...
        )
    )
)
goto :cleanup

:cleanup
echo.
echo ===============================================================================
echo [RESTORE] Examination concluded. Restoring workstation policies...
echo ===============================================================================

:: 0. Wait up to 12s for security agent to restore volume/policies gracefully on finished exit before force-killing
powershell -NoProfile -Command "for ($w=0; $w -lt 24; $w++) { $a = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'exam_proctor_agent.exe' -or $_.Name -eq 'uai_proctor_agent.exe' -or ($_.CommandLine -and $_.CommandLine.ToLower().Contains('proctor_agent.py')) }; if (-not $a) { break }; Start-Sleep -Milliseconds 500 }" >nul 2>&1
taskkill /F /T /IM exam_proctor_agent.exe >nul 2>&1
taskkill /F /T /IM uai_proctor_agent.exe >nul 2>&1
powershell -NoProfile -Command ^
    "$p = $env:PROFILE_DIR.ToLower(); " ^
    "Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { ($_.Name -eq 'chrome.exe' -or $_.Name -eq 'msedge.exe') -and $_.CommandLine -and ($_.CommandLine.ToLower().Contains($p) -or $_.CommandLine -like '*ExamProctor\kiosk_profile*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; " ^
    "Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*proctor_agent.py*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

:: 1. Execute RESTORE_STUDENT_LAPTOP.bat SYNCHRONOUSLY FIRST (before deleting any script/zip/folder)
::    Pass --no-kill-agent --no-restart-explorer so restore completes safely; inline passes follow
::    to guarantee full restoration even if RESTORE_STUDENT_LAPTOP.bat was not extracted locally.
if "%KEEP_LAB_FILES%"=="1" set "UAI_KEEP_LAB_FILES=1"
if exist "%~dp0KEEP_LAB_FILES.flag" set "UAI_KEEP_LAB_FILES=1"
if exist "%~dp0RESTORE_STUDENT_LAPTOP.bat" (
    echo [RESTORE] Running RESTORE_STUDENT_LAPTOP.bat...
    call "%~dp0RESTORE_STUDENT_LAPTOP.bat" --silent --no-kill-agent --no-restart-explorer
) else if exist "%CD%\RESTORE_STUDENT_LAPTOP.bat" (
    echo [RESTORE] Running RESTORE_STUDENT_LAPTOP.bat...
    call "%CD%\RESTORE_STUDENT_LAPTOP.bat" --silent --no-kill-agent --no-restart-explorer
) else if exist "%STATE_DIR%\RESTORE_STUDENT_LAPTOP.bat" (
    echo [RESTORE] Running RESTORE_STUDENT_LAPTOP.bat...
    call "%STATE_DIR%\RESTORE_STUDENT_LAPTOP.bat" --silent --no-kill-agent --no-restart-explorer
) else if exist "%ProgramData%\ExamProctor\RESTORE_STUDENT_LAPTOP.bat" (
    echo [RESTORE] Running RESTORE_STUDENT_LAPTOP.bat...
    call "%ProgramData%\ExamProctor\RESTORE_STUDENT_LAPTOP.bat" --silent --no-kill-agent --no-restart-explorer
) else if exist "%ProgramData%\UAIExam\RESTORE_STUDENT_LAPTOP.bat" (
    echo [RESTORE] Running RESTORE_STUDENT_LAPTOP.bat...
    call "%ProgramData%\UAIExam\RESTORE_STUDENT_LAPTOP.bat" --silent --no-kill-agent --no-restart-explorer
)

:: Restore Chrome Remote Desktop service if installed
sc config chromoting start= demand >nul 2>&1

:: 2. Always verify & finish full inline restoration guarantees BEFORE any file cleanup

:: Terminate Kiosk Browser Instances Holding Profile Locks
powershell -NoProfile -Command ^
    "$p = $env:PROFILE_DIR.ToLower(); " ^
    "Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'chrome.exe' -or $_.Name -eq 'msedge.exe') -and $_.CommandLine -and $_.CommandLine.ToLower().Contains($p) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

:: Close any rogue Intel Graphics or HP OMEN control panels
taskkill /F /IM igcc.exe /IM intelgraphicscommandcenter.exe /IM cptoolhost.exe /IM igfxtray.exe /IM gcctranslator.exe >nul 2>&1
taskkill /F /IM OmenCommandCenter.exe /IM OmenGamingHub.exe /IM OmenCap.exe /IM HPSystemEventUtilityHost.exe /IM HPSystemEventUtility.exe >nul 2>&1

:: Remove Browser Policies (Chrome)
reg delete "HKLM\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1

:: Remove Browser Policies (Edge)
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1

:: Remove any stray outbound firewall rules (ExamProctor & legacy UAI Exam), ensure normal outbound access, and flush DNS
for %%R in (
    "ExamProctor - HTTP (Port 80)"
    "ExamProctor - HTTP (Port 8000)"
    "ExamProctor - HTTP (Port 8080)"
    "ExamProctor - HTTP (Custom)"
    "ExamProctor - HTTP Outbound"
    "ExamProctor - HTTPS Outbound"
    "ExamProctor - HTTPS Redirect"
    "ExamProctor - Dev Port Outbound"
    "ExamProctor - Dev Port"
    "ExamProctor - WebSocket"
    "UAI Exam - HTTP (Port 80)"
    "UAI Exam - HTTP (Port 8000)"
    "UAI Exam - HTTP (Port 8080)"
    "UAI Exam - HTTP (Custom)"
    "UAI Exam - HTTP Outbound"
    "UAI Exam - HTTPS Outbound"
    "UAI Exam - HTTPS Redirect"
    "UAI Exam - Dev Port Outbound"
    "UAI Exam - Dev Port"
    "UAI Exam - WebSocket"
) do netsh advfirewall firewall delete rule name=%%R >nul 2>&1
if defined PARSED_PORT (
    netsh advfirewall firewall delete rule name="ExamProctor - HTTP (Port !PARSED_PORT!)" >nul 2>&1
    netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port !PARSED_PORT!)" >nul 2>&1
)
powershell -NoProfile -Command ^
    "Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match '^(ExamProctor|UAI Exam) - (HTTP|HTTPS|Dev Port|WebSocket)' -or $_.DisplayName -like '*sandbox*block*' } | Remove-NetFirewallRule -ErrorAction SilentlyContinue; " ^
    "try { Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-NetAdapter -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1
netsh advfirewall set allprofiles firewallpolicy blockinbound,allowoutbound >nul 2>&1
ipconfig /flushdns >nul 2>&1

:: Restore Taskbar if hidden
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Tray -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } } } catch {}" >nul 2>&1

:: Restore System Policies: Task Manager, Lock Workstation, Change Password, Regedit, Explorer Keys
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
for %%H in (HKLM HKCU) do (
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v HideFastUserSwitching /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v NoLogoff /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWindowsHotKey /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
    reg delete "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
    reg add "%%H\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    reg delete "%%H\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
)
reg add "HKCU\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Clipboard" /v ClipboardHistoryCloudEnabled /t REG_DWORD /d 1 /f >nul 2>&1
sc config cbdhsvc start= auto >nul 2>&1
net start cbdhsvc >nul 2>&1
reg delete "HKLM\SYSTEM\CurrentControlSet\Control\Keyboard Layout" /v "Scancode Map" /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKLM\Control Panel\Desktop" /v ForegroundLockTimeout /t REG_DWORD /d 0 /f >nul 2>&1
reg add "HKCU\Control Panel\Desktop" /v ScreenSaveActive /t REG_SZ /d 1 /f >nul 2>&1

:: Re-enable Taskbar and un-topmost all application windows
powershell -NoProfile -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport(\"user32.dll\")] public static extern bool EnableWindow(IntPtr hWnd, bool bEnable); [DllImport(\"user32.dll\")] public static extern bool IsWindowVisible(IntPtr hWnd); [DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName); [DllImport(\"user32.dll\")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags); [DllImport(\"user32.dll\")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex); [DllImport(\"user32.dll\")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam); public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam); [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfoW(int uAction, int uParam, IntPtr lpvParam, int fuWinIni); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(int uLockCode);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32Restore -PassThru; foreach ($c in @('Shell_TrayWnd', 'Shell_SecondaryTrayWnd')) { $h = $w::FindWindow($c, $null); if ($h -ne [IntPtr]::Zero) { [void]$w::ShowWindow($h, 5); [void]$w::EnableWindow($h, $true) } }; [void]$w::SystemParametersInfoW(0x2001, 0, [IntPtr]::Zero, 3); [void]$w::LockSetForegroundWindow(2); $w::EnumWindows({ param($h, $l) if ($w::IsWindowVisible($h) -and ($w::GetWindowLong($h, -20) -band 0x0008)) { [void]$w::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x0013) }; return $true }, [IntPtr]::Zero) } catch {}" >nul 2>&1

:: Close any orphaned secondary screen blanker windows (ExamProctor & legacy UAI Exam)
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$code = '[DllImport(\"user32.dll\")] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport(\"user32.dll\")] public static extern bool DestroyWindow(IntPtr h);'; " ^
    "try { $w = Add-Type -MemberDefinition $code -Name Win32KillBlankers -PassThru; foreach ($ttl in @('ExamProctor - Secondary Display Disabled', 'UAI Exam - Secondary Display Disabled')) { do { $h = $w::FindWindow($null, $ttl); if ($h -ne [IntPtr]::Zero) { [void]$w::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); [void]$w::DestroyWindow($h) } } while ($h -ne [IntPtr]::Zero) } } catch {}" >nul 2>&1

:: Restore disabled audio endpoints and Bluetooth hardware / service
sc config bthserv start= auto >nul 2>&1
net start bthserv >nul 2>&1
sc config Audiosrv start= auto >nul 2>&1
net start Audiosrv >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "try { Get-PnpDevice -Class Bluetooth, AudioEndpoint -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' -or $_.FriendlyName -match 'Headphone|Headset|Earphone|AirPods|Buds' -or $_.Class -eq 'Bluetooth' -or $_.Class -eq 'AudioEndpoint' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue; Get-PnpDevice -Class Mouse, HIDClass -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Disabled' } | Enable-PnpDevice -Confirm:$false -ErrorAction SilentlyContinue } catch {}" >nul 2>&1

:: Restore Windows Shell auto-restart and relaunch explorer.exe
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
reg add "HKCU\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" /v AutoRestartShell /t REG_DWORD /d 1 /f >nul 2>&1
powershell -NoProfile -Command "if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe -ErrorAction SilentlyContinue; Invoke-WmiMethod -Class Win32_Process -Name Create -ArgumentList 'C:\Windows\explorer.exe' -ErrorAction SilentlyContinue }" >nul 2>&1

:: Restore Default Accessibility Flags (StickyKeys=506, Keyboard Response=122, ToggleKeys=58)
if exist "%STATE_DIR%\orig_accessibility.reg" (
    reg import "%STATE_DIR%\orig_accessibility.reg" >nul 2>&1
) else (
    reg add "HKCU\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
    reg add "HKCU\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
)

:: Restore Trackpad Gestures and Edge Swipes
reg add "HKCU\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
for %%R in ("HKCU\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" "HKLM\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad") do (
    reg add %%R /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipeEnabled /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSlideVertAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerHorzAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerUpAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerDownAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTapAction /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v EnableEdgy /t REG_DWORD /d 1 /f >nul 2>&1
)
if exist "%STATE_DIR%\orig_touchpad.reg" (
    reg import "%STATE_DIR%\orig_touchpad.reg" >nul 2>&1
)
if exist "%STATE_DIR%\orig_touchpad_hklm.reg" (
    reg import "%STATE_DIR%\orig_touchpad_hklm.reg" >nul 2>&1
)
:: Restore ELAN SmartPad (ETDCtrl.exe) Multi-Finger Gestures (HKCU and HKLM)
for %%R in ("HKCU\Software\Elantech\SmartPad" "HKCU\Software\Elantech\Gesture" "HKLM\Software\Elantech\SmartPad" "HKLM\Software\Elantech\Gesture") do (
    reg add %%R /v ThreeFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFinger_Tap_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerMove_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Edge_Swipe_Enable /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v Mag_Enable /t REG_DWORD /d 1 /f >nul 2>&1
)
:: Restore Synaptics Touchpad Gestures
for %%R in ("HKCU\Software\Synaptics\SynTP\Defaults" "HKCU\Software\Synaptics\SynTPEnh" "HKLM\Software\Synaptics\SynTP\Defaults" "HKLM\Software\Synaptics\SynTPEnh") do (
    reg add %%R /v 3FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerGestures /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 3FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v 4FingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
)
:: Restore ALPS Touchpad Gestures
for %%R in ("HKCU\Software\Alps\Apoint\Gesture" "HKCU\Software\Alps\Apoint" "HKLM\Software\Alps\Apoint\Gesture" "HKLM\Software\Alps\Apoint") do (
    reg add %%R /v ThreeFingerGesture /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerGesture /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v MultiFingerEnable /t REG_DWORD /d 1 /f >nul 2>&1
)
:: Restore ASUS Smart Gesture
for %%R in ("HKCU\Software\ASUS\ASUS Smart Gesture" "HKLM\Software\ASUS\ASUS Smart Gesture") do (
    reg add %%R /v ThreeFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerSwipe /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v ThreeFingerTap /t REG_DWORD /d 1 /f >nul 2>&1
    reg add %%R /v FourFingerTap /t REG_DWORD /d 1 /f >nul 2>&1
)
if exist "%STATE_DIR%\orig_touchpad.reg" reg import "%STATE_DIR%\orig_touchpad.reg" >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v TurnOffMultitaskingGestures /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
:: Clean up any rogue Intel graphics or HP OMEN utility windows that opened
taskkill /F /IM igcc.exe /IM intelgraphicscommandcenter.exe /IM cptoolhost.exe /IM igfxtray.exe /IM gcctranslator.exe >nul 2>&1
taskkill /F /IM OmenCommandCenter.exe /IM OmenGamingHub.exe /IM OmenCap.exe /IM HPSystemEventUtilityHost.exe /IM HPSystemEventUtility.exe >nul 2>&1

:: Restore across all loaded user profiles in HKU
for /f "tokens=*" %%S in ('reg query HKU 2^>nul') do (
    echo %%S | findstr /i "_Classes" >nul || (
        set "SID_SAFE=%%~nxS"
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableLockWorkstation /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableChangePassword /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableRegistryTools /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoLogoff /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" /v NoClose /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoWinKeys /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoDesktop /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoTrayContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v NoViewContextMenu /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisabledHotkeys /f >nul 2>&1
        reg delete "%%S\Software\Policies\Microsoft\Windows\Explorer" /v DisableVirtualDesktopManager /f >nul 2>&1
        reg delete "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v DisabledHotkeys /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v TaskbarSd /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Clipboard" /v EnableClipboardHistory /t REG_DWORD /d 1 /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Google\Chrome" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Edge" /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\StickyKeys" /v Flags /t REG_SZ /d 506 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v Flags /t REG_SZ /d 122 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v DelayBeforeAcceptance /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatDelay /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v AutoRepeatRate /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\Keyboard Response" /v BounceTime /t REG_SZ /d 0 /f >nul 2>&1
        reg add "%%S\Control Panel\Accessibility\ToggleKeys" /v Flags /t REG_SZ /d 58 /f >nul 2>&1
        reg add "%%S\Control Panel\Desktop" /v TouchGestureSetting /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerSlideEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v ThreeFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        reg add "%%S\Software\Microsoft\Windows\CurrentVersion\PrecisionTouchPad" /v FourFingerTapEnabled /t REG_DWORD /d 1 /f >nul 2>&1
        if not "!SID_SAFE!"=="" (
            if exist "%STATE_DIR%\orig_acc_!SID_SAFE!.reg" reg import "%STATE_DIR%\orig_acc_!SID_SAFE!.reg" >nul 2>&1
            if exist "%STATE_DIR%\orig_tp_!SID_SAFE!.reg" reg import "%STATE_DIR%\orig_tp_!SID_SAFE!.reg" >nul 2>&1
        )
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /v AllowEdgeSwipe /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\EdgeUI" /f >nul 2>&1
        reg delete "%%S\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
    )
)
reg delete "HKLM\Software\Microsoft\Windows\CurrentVersion\RunOnce" /v UAIExamCrashRecovery /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1
reg delete "HKCU\SOFTWARE\Policies\Microsoft\Windows\System" /v AllowClipboardHistory /f >nul 2>&1

:: Refresh per-user shell parameters, FilterKeys/StickyKeys/ToggleKeys kernel state, and broadcast WM_SETTINGCHANGE
rundll32.exe user32.dll,UpdatePerUserSystemParameters 1, True >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$cs = 'using System; using System.Runtime.InteropServices; public class ExamKernUnlock2 { [DllImport(\"user32.dll\", SetLastError=true)] public static extern bool SystemParametersInfoW(uint uAction, uint uParam, IntPtr lpvParam, uint fuWinIni); [DllImport(\"user32.dll\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); [DllImport(\"user32.dll\")] public static extern bool LockSetForegroundWindow(uint uLockCode); [StructLayout(LayoutKind.Sequential)] public struct FILTERKEYS { public uint cbSize; public uint dwFlags; public uint iWaitMSec; public uint iDelayMSec; public uint iRepeatMSec; public uint iBounceMSec; } [StructLayout(LayoutKind.Sequential)] public struct STICKYKEYS { public uint cbSize; public uint dwFlags; } [StructLayout(LayoutKind.Sequential)] public struct TOGGLEKEYS { public uint cbSize; public uint dwFlags; } public static void Apply() { try { var fk = new FILTERKEYS { cbSize = (uint)Marshal.SizeOf(typeof(FILTERKEYS)), dwFlags = 0 }; IntPtr pFk = Marshal.AllocHGlobal(Marshal.SizeOf(fk)); Marshal.StructureToPtr(fk, pFk, false); SystemParametersInfoW(0x0033, (uint)Marshal.SizeOf(fk), pFk, 3); Marshal.FreeHGlobal(pFk); var sk = new STICKYKEYS { cbSize = (uint)Marshal.SizeOf(typeof(STICKYKEYS)), dwFlags = 506 }; IntPtr pSk = Marshal.AllocHGlobal(Marshal.SizeOf(sk)); Marshal.StructureToPtr(sk, pSk, false); SystemParametersInfoW(0x003B, (uint)Marshal.SizeOf(sk), pSk, 3); Marshal.FreeHGlobal(pSk); var tk = new TOGGLEKEYS { cbSize = (uint)Marshal.SizeOf(typeof(TOGGLEKEYS)), dwFlags = 58 }; IntPtr pTk = Marshal.AllocHGlobal(Marshal.SizeOf(tk)); Marshal.StructureToPtr(tk, pTk, false); SystemParametersInfoW(0x0035, (uint)Marshal.SizeOf(tk), pTk, 3); Marshal.FreeHGlobal(pTk); IntPtr pGv = Marshal.AllocHGlobal(4); Marshal.WriteInt32(pGv, 0x1F); SystemParametersInfoW(0x201B, 0, pGv, 3); Marshal.FreeHGlobal(pGv); SystemParametersInfoW(0x2001, 0, IntPtr.Zero, 3); LockSetForegroundWindow(2); IntPtr res = IntPtr.Zero; foreach (var p in new[] { \"Policy\", \"Environment\", \"PrecisionTouchPad\", \"TouchGestureSetting\", \"Keyboard\", \"\" }) { SendMessageTimeout((IntPtr)0xffff, 0x001a, IntPtr.Zero, p, 2, 250, out res); } } catch {} } }'; " ^
    "try { Add-Type -TypeDefinition $cs -Language CSharp -ErrorAction SilentlyContinue; [ExamKernUnlock2]::Apply() } catch {}" >nul 2>&1

:: Restart Explorer cleanly ONCE so taskbar and hotkey registrations (Win+D, Win+X, Win+V) are 100% refreshed
taskkill /F /IM explorer.exe >nul 2>&1
start explorer.exe
powershell -NoProfile -Command "Start-Sleep -Milliseconds 600; if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Invoke-WmiMethod -Class Win32_Process -Name Create -ArgumentList 'C:\Windows\explorer.exe' }" >nul 2>&1

:cleanup_after_restore
:: Ensure state directories are removed AFTER full restoration & snapshot import complete
ping -n 3 127.0.0.1 >nul
powershell -NoProfile -Command "Remove-Item -LiteralPath $env:STATE_DIR -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item -LiteralPath (Join-Path $env:ProgramData 'ExamProctor') -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item -LiteralPath (Join-Path $env:ProgramData 'UAIExam') -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item -Path (Join-Path $env:USERPROFILE '.uai_exam\finished*.flag') -Force -ErrorAction SilentlyContinue" >nul 2>&1
if exist "%STATE_DIR%" rmdir /s /q "%STATE_DIR%" >nul 2>&1
if exist "%ProgramData%\ExamProctor" rmdir /s /q "%ProgramData%\ExamProctor" >nul 2>&1
if exist "%ProgramData%\UAIExam" rmdir /s /q "%ProgramData%\UAIExam" >nul 2>&1
if exist "%USERPROFILE%\.uai_exam\finished*.flag" del /f /q "%USERPROFILE%\.uai_exam\finished*.flag" >nul 2>&1

:: Clean up extracted files, downloaded ZIPs, and extracted folder (safe guard: never touch development repository, lab mode, or error preserve mode)
if "%PRESERVE_INSTALLER%"=="1" goto :preserve_end
if "%KEEP_LAB_FILES%"=="1" goto :preserve_end
if exist "%~dp0KEEP_LAB_FILES.flag" goto :preserve_end
if not exist "%~dp0.git" if not exist "%~dp0backend" if not exist "%~dp0client_agent" if not exist "%~dp0tests" (
    set "FOLDER=!SELF_DIR!"
    if "!FOLDER:~-1!"=="\" set "FOLDER=!FOLDER:~0,-1!"
    set "SELF_FOLDER=!FOLDER!"
    set "PARENT_FOLDER="
    for %%P in ("!FOLDER!\..") do set "PARENT_FOLDER=%%~fP"
    set "IS_SPECIAL_DIR=0"
    if /i "!FOLDER!"=="%USERPROFILE%\Downloads" set "IS_SPECIAL_DIR=1"
    if /i "!FOLDER!"=="%USERPROFILE%\Desktop" set "IS_SPECIAL_DIR=1"
    if /i "!FOLDER!"=="%USERPROFILE%\Documents" set "IS_SPECIAL_DIR=1"
    if /i "!FOLDER!"=="%USERPROFILE%" set "IS_SPECIAL_DIR=1"
    if /i "!FOLDER!"=="%SystemRoot%" set "IS_SPECIAL_DIR=1"
    if /i "!FOLDER!"=="%SystemRoot%\System32" set "IS_SPECIAL_DIR=1"
    if "!FOLDER:~1!"==":" set "IS_SPECIAL_DIR=1"

    :: Move cmd.exe working directory to TEMP BEFORE deleting extracted files or parent folder
    cd /d "%TEMP%"

    for %%F in (exam_proctor_agent.exe uai_proctor_agent.exe proctor_agent.py proctor_agent_posix.py server_ca.crt README_INSTRUCTIONS.txt README.txt restore_workstation.bat RESTORE_STUDENT_LAPTOP.bat EMERGENCY_UNLOCK.bat pre_exam_check.bat unlock.ps1 remote_check.txt preflight_check.txt vm_check.txt finished.flag) do (
        if exist "!SELF_FOLDER!\%%F" del /f /q "!SELF_FOLDER!\%%F" >nul 2>&1
    )
    if exist "!SELF_FOLDER!\finished*.flag" del /f /q "!SELF_FOLDER!\finished*.flag" >nul 2>&1
    for %%D in ("%USERPROFILE%\Downloads" "%USERPROFILE%\Desktop" "%USERPROFILE%\Documents" "!SELF_FOLDER!" "!PARENT_FOLDER!") do (
        if exist "%%~D\UAI_Exam_Kiosk*.zip" del /f /q "%%~D\UAI_Exam_Kiosk*.zip" >nul 2>&1
        if exist "%%~D\Exam_Kiosk*.zip" del /f /q "%%~D\Exam_Kiosk*.zip" >nul 2>&1
    )

    echo [DONE] Workstation unlocked and cleaned up successfully.
    echo        All exam files, ZIP archives, and temporary folders are being removed.
    echo        You may collect your belongings and exit the examination hall.
    ping -n 3 127.0.0.1 >nul

    if "!IS_SPECIAL_DIR!"=="1" (
        start "" powershell -NoProfile -WindowStyle Hidden -Command "[Environment]::CurrentDirectory = $env:TEMP; Set-Location -LiteralPath $env:TEMP; for ($r = 0; $r -lt 12; $r++) { Start-Sleep -Milliseconds 500; if ($env:SELF_BAT -and (Test-Path -LiteralPath $env:SELF_BAT)) { Remove-Item -LiteralPath $env:SELF_BAT -Force -ErrorAction SilentlyContinue }; foreach ($zd in @((Join-Path $env:USERPROFILE 'Downloads'), (Join-Path $env:USERPROFILE 'Desktop'), (Join-Path $env:USERPROFILE 'Documents'))) { if ($zd -and (Test-Path -LiteralPath $zd)) { Get-ChildItem -LiteralPath $zd -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(UAI_Exam_Kiosk|Exam_Kiosk)' } | ForEach-Object { $dp = $_.FullName; if (-not (Test-Path (Join-Path $dp 'KEEP_LAB_FILES.flag')) -and -not (Test-Path (Join-Path $dp '.git')) -and -not (Test-Path (Join-Path $dp 'backend')) -and ((Test-Path (Join-Path $dp 'exam_proctor_agent.exe')) -or (Get-ChildItem -LiteralPath $dp -Filter '*launch_exam_kiosk*.bat' -ErrorAction SilentlyContinue) -or (Get-ChildItem -LiteralPath $dp -Filter 'UAI_Exam_Kiosk*.bat' -ErrorAction SilentlyContinue))) { Remove-Item -LiteralPath $dp -Recurse -Force -ErrorAction SilentlyContinue } } } }; if (-not (Test-Path -LiteralPath $env:SELF_BAT)) { break } }; try { $sh = New-Object -ComObject Shell.Application -ErrorAction SilentlyContinue; $rb = if ($sh) { $sh.Namespace(10) } else { $null }; if ($rb) { foreach ($it in @($rb.Items())) { if ([string]$it.Name -match '^(UAI_Exam_Kiosk|Exam_Kiosk)') { $rp = [string]$it.Path; if ($rp -and (Test-Path -LiteralPath $rp) -and -not (Test-Path (Join-Path $rp 'KEEP_LAB_FILES.flag'))) { $lf = Split-Path -Leaf $rp; $mf = Join-Path (Split-Path -Parent $rp) ($lf -replace '^\$R', '$I'); Remove-Item -LiteralPath $rp -Recurse -Force -ErrorAction SilentlyContinue; if ($mf -ne $rp -and (Test-Path -LiteralPath $mf)) { Remove-Item -LiteralPath $mf -Force -ErrorAction SilentlyContinue } } } } } } catch {}"
    ) else (
        start "" powershell -NoProfile -WindowStyle Hidden -Command "[Environment]::CurrentDirectory = $env:TEMP; Set-Location -LiteralPath $env:TEMP; $f = $env:SELF_FOLDER; $pDir = if ($f) { Split-Path -Parent $f } else { '' }; for ($r = 0; $r -lt 15; $r++) { Start-Sleep -Milliseconds 600; if ($env:SELF_BAT -and (Test-Path -LiteralPath $env:SELF_BAT)) { Remove-Item -LiteralPath $env:SELF_BAT -Force -ErrorAction SilentlyContinue }; foreach ($zd in @($pDir, (Join-Path $env:USERPROFILE 'Downloads'), (Join-Path $env:USERPROFILE 'Desktop'), (Join-Path $env:USERPROFILE 'Documents'))) { if ($zd -and (Test-Path -LiteralPath $zd)) { Get-ChildItem -LiteralPath $zd -Filter 'UAI_Exam_Kiosk*.zip' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue; Get-ChildItem -LiteralPath $zd -Filter 'Exam_Kiosk*.zip' -Force -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue; Get-ChildItem -LiteralPath $zd -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^(UAI_Exam_Kiosk|Exam_Kiosk)' } | ForEach-Object { $dp = $_.FullName; if (-not (Test-Path (Join-Path $dp 'KEEP_LAB_FILES.flag')) -and -not (Test-Path (Join-Path $dp '.git')) -and -not (Test-Path (Join-Path $dp 'backend')) -and ((Test-Path (Join-Path $dp 'exam_proctor_agent.exe')) -or (Get-ChildItem -LiteralPath $dp -Filter '*launch_exam_kiosk*.bat' -ErrorAction SilentlyContinue) -or (Get-ChildItem -LiteralPath $dp -Filter 'UAI_Exam_Kiosk*.bat' -ErrorAction SilentlyContinue))) { Remove-Item -LiteralPath $dp -Recurse -Force -ErrorAction SilentlyContinue } } } }; if (-not $f -or -not (Test-Path -LiteralPath $f)) { break }; $rem = @(Get-ChildItem -LiteralPath $f -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch '^(remote_check|preflight_check|vm_check|finished.*|desktop\.ini|thumbs\.db|.*\.log|.*\.txt|UAI_Exam_Kiosk.*\.bat|launch_exam_kiosk.*\.bat|RESTORE_STUDENT_LAPTOP\.bat|restore_workstation\.bat|EMERGENCY_UNLOCK\.bat|pre_exam_check\.bat|unlock\.ps1|server_ca\.crt|exam_proctor_agent.*|uai_proctor_agent.*|proctor_agent.*\.py)$' }); if ($rem.Count -eq 0) { Remove-Item -LiteralPath $f -Recurse -Force -ErrorAction SilentlyContinue }; if (-not (Test-Path -LiteralPath $f)) { break } }; try { $sh = New-Object -ComObject Shell.Application -ErrorAction SilentlyContinue; $rb = if ($sh) { $sh.Namespace(10) } else { $null }; if ($rb) { foreach ($it in @($rb.Items())) { if ([string]$it.Name -match '^(UAI_Exam_Kiosk|Exam_Kiosk)') { $rp = [string]$it.Path; if ($rp -and (Test-Path -LiteralPath $rp) -and -not (Test-Path (Join-Path $rp 'KEEP_LAB_FILES.flag'))) { $lf = Split-Path -Leaf $rp; $mf = Join-Path (Split-Path -Parent $rp) ($lf -replace '^\$R', '$I'); Remove-Item -LiteralPath $rp -Recurse -Force -ErrorAction SilentlyContinue; if ($mf -ne $rp -and (Test-Path -LiteralPath $mf)) { Remove-Item -LiteralPath $mf -Force -ErrorAction SilentlyContinue } } } } } } catch {}"
    )
    exit /b
)

:preserve_end
if "%KEEP_LAB_FILES%"=="1" (
    echo [DONE] Workstation unlocked and restored successfully.
    echo        [LAB MODE] Launcher, restore script, and agent EXE were preserved for future exams.
) else if exist "%~dp0KEEP_LAB_FILES.flag" (
    echo [DONE] Workstation unlocked and restored successfully.
    echo        [LAB MODE] Launcher, restore script, and agent EXE were preserved for future exams.
) else if "%PRESERVE_INSTALLER%"=="1" (
    echo [DONE] Workstation unlocked and restored successfully.
    echo        Launcher files were preserved because the exam session did not complete normally.
) else (
    echo [DONE] Workstation unlocked and cleaned up successfully.
    echo        All exam files and agent binaries have been removed.
)
echo        You may collect your belongings and exit the examination hall.
ping -n 4 127.0.0.1 >nul
exit /b

:early_abort
sc config chromoting start= demand >nul 2>&1
netsh advfirewall firewall delete rule name="ExamProctor - HTTP (Port !PARSED_PORT!)" >nul 2>&1
netsh advfirewall firewall delete rule name="UAI Exam - HTTP (Port !PARSED_PORT!)" >nul 2>&1
exit /b 1
