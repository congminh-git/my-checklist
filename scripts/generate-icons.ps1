Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(79, 70, 229))
  $g.FillRectangle($bg, 0, 0, $size, $size)

  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, ($size * 0.09))
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

  $pts = @(
    (New-Object System.Drawing.PointF(($size * 0.28), ($size * 0.52))),
    (New-Object System.Drawing.PointF(($size * 0.44), ($size * 0.68))),
    (New-Object System.Drawing.PointF(($size * 0.73), ($size * 0.34)))
  )
  $g.DrawLines($pen, $pts)

  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output "wrote $path"
}

New-Item -ItemType Directory -Force -Path "public/icons" | Out-Null
New-Icon 192 "public/icons/icon-192.png"
New-Icon 512 "public/icons/icon-512.png"
New-Icon 180 "public/icons/apple-touch-icon.png"
