# Quick Start Script for CF AI Code Reviewer
# Run this in PowerShell to set up everything automatically

Write-Host "🚀 CF AI Code Reviewer - Quick Setup" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check Node.js
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
$nodeCheck = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCheck) {
    $nodeVersion = node --version
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Node.js not found. Please install from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Step 2: Install dependencies
Write-Host ""
Write-Host "Installing dependencies..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Dependencies installed successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

# Step 3: Check Wrangler login
Write-Host ""
Write-Host "Checking Cloudflare authentication..." -ForegroundColor Yellow
Write-Host "If browser opens, please log in to Cloudflare" -ForegroundColor Cyan
npx wrangler whoami

# Step 4: Instructions
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Enable Workers AI in dashboard:" -ForegroundColor White
Write-Host "   https://dash.cloudflare.com -> Workers and Pages -> AI" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Start development server:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "3. Open browser to:" -ForegroundColor White
Write-Host "   http://localhost:8787" -ForegroundColor Yellow
Write-Host ""
Write-Host "4. When ready, deploy:" -ForegroundColor White
Write-Host "   npm run deploy" -ForegroundColor Yellow
Write-Host ""
Write-Host "📚 Read NEXT_STEPS.md for detailed instructions" -ForegroundColor Cyan
Write-Host ""
