@echo off
setlocal

set "SCRIPT_DIR=%~dp0"
set "MAVEN_HOME=%SCRIPT_DIR%tools\apache-maven-3.9.9"

if not exist "%MAVEN_HOME%\bin\mvn.cmd" (
  echo Maven not found at "%MAVEN_HOME%".
  echo Download and extract Apache Maven 3.9.9 into the backend\tools directory first.
  exit /b 1
)

if "%JAVA_HOME%"=="" (
  for /d %%D in ("%ProgramFiles%\Microsoft\jdk-*") do (
    set "JAVA_HOME=%%~fD"
  )
)

if "%JAVA_HOME%"=="" (
  for /d %%D in ("%ProgramFiles%\Eclipse Adoptium\jdk-*") do (
    set "JAVA_HOME=%%~fD"
  )
)

if "%JAVA_HOME%"=="" (
  echo JAVA_HOME is not set and no local JDK installation was found.
  exit /b 1
)

set "PATH=%JAVA_HOME%\bin;%MAVEN_HOME%\bin;%PATH%"
call "%MAVEN_HOME%\bin\mvn.cmd" %*
