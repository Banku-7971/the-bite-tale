Add-Type -AssemblyName System.Drawing
$src = 'C:\Users\rishi\Documents\the-bite-tale\public\logo.jpg'
$dst = 'C:\Users\rishi\Documents\the-bite-tale\public\logo-boot.jpg'
$img = [System.Drawing.Image]::FromFile($src)
$bmp = New-Object System.Drawing.Bitmap(256, 256)
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gfx.DrawImage($img, 0, 0, 256, 256)
$bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Jpeg)
$gfx.Dispose()
$bmp.Dispose()
$img.Dispose()
Write-Host "Created logo-boot.jpg ($((Get-Item $dst).Length) bytes)"