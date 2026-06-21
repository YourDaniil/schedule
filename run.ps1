$mavenDir = Join-Path $PSScriptRoot ".maven"
$mvnCmd = Join-Path $mavenDir "apache-maven-3.9.6\bin\mvn.cmd"

if (-not (Test-Path $mvnCmd)) {
    Write-Host "Maven не найден. Загрузка Apache Maven 3.9.6..." -ForegroundColor Cyan
    $zipUrl = "https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip"
    $zipFile = Join-Path $PSScriptRoot "maven.zip"
    
    Invoke-WebRequest -Uri $zipUrl -OutFile $zipFile
    Write-Host "Распаковка Maven..." -ForegroundColor Cyan
    Expand-Archive -Path $zipFile -DestinationPath $mavenDir -Force
    Remove-Item $zipFile
    Write-Host "Maven успешно установлен в папку .maven." -ForegroundColor Green
}

Write-Host "Запуск сборки и старт приложения Spring Boot..." -ForegroundColor Green
& $mvnCmd spring-boot:run
