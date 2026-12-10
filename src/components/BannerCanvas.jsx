import { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, PackagePlus, Sparkles, X } from 'lucide-react';
import { BANNER_THEMES } from '../data/presets';

function wrapLines(ctx, text, maxWidth) {
  if (!text) return [];
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawStylizedTire(ctx, cx, cy, r) {
  ctx.save();
  // Ground shadow
  const shadowGrad = ctx.createRadialGradient(cx, cy + r * 0.92, 10, cx, cy + r * 0.92, r * 1.05);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.75)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.92, r * 0.95, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer tire tread body (3D angled cylinder look)
  const tireGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  tireGrad.addColorStop(0, '#374151');
  tireGrad.addColorStop(0.35, '#1f2937');
  tireGrad.addColorStop(0.7, '#111827');
  tireGrad.addColorStop(1, '#030712');

  ctx.fillStyle = tireGrad;
  ctx.beginPath();
  ctx.ellipse(cx - 28, cy, r * 0.88, r, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tread grooves on left side
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  for (let angle = -1.25; angle <= 1.25; angle += 0.14) {
    const y = cy + Math.sin(angle) * (r * 0.9);
    const xLeft = cx - 28 - Math.cos(angle) * (r * 0.84);
    ctx.beginPath();
    ctx.moveTo(xLeft, y);
    ctx.lineTo(xLeft + 52, y - 10);
    ctx.stroke();
  }

  // Sidewall face
  const sideGrad = ctx.createRadialGradient(cx + 32, cy, r * 0.2, cx + 32, cy, r * 0.85);
  sideGrad.addColorStop(0, '#0f172a');
  sideGrad.addColorStop(0.65, '#1f2937');
  sideGrad.addColorStop(0.9, '#374151');
  sideGrad.addColorStop(1, '#111827');

  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.ellipse(cx + 28, cy, r * 0.68, r * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner rim hollow
  ctx.fillStyle = '#030712';
  ctx.beginPath();
  ctx.ellipse(cx + 34, cy, r * 0.42, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rim highlight
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx + 34, cy, r * 0.44, r * 0.64, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawAkerAdBlue(ctx, size, promo, productImg, aiBgImg, brandLogoImg) {
  if (aiBgImg) {
    const scale = Math.max(size / aiBgImg.width, size / aiBgImg.height);
    const dw = aiBgImg.width * scale;
    const dh = aiBgImg.height * scale;
    ctx.drawImage(aiBgImg, (size - dw) / 2, (size - dh) / 2, dw, dh);
    const scrim = ctx.createLinearGradient(0, 0, 0, size);
    scrim.addColorStop(0, 'rgba(2, 11, 40, 0.72)');
    scrim.addColorStop(0.45, 'rgba(2, 11, 40, 0.25)');
    scrim.addColorStop(1, 'rgba(2, 11, 40, 0.85)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, size, size);
  } else {
    // 1. Deep Royal Blue Radial Background
    const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.46, 80, size * 0.5, size * 0.5, size * 0.78);
    bgGrad.addColorStop(0, '#1d63dc');
    bgGrad.addColorStop(0.45, '#0a338c');
    bgGrad.addColorStop(1, '#020b28');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);
  }

  // 2. Diagonal Neon-Blue / Gold Light Beams
  const drawBeam = (x1, y1, x2, y2, color, width) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };

  drawBeam(0, 220, size, 720, 'rgba(56, 189, 248, 0.45)', 5);
  drawBeam(0, 820, size, 260, 'rgba(251, 146, 60, 0.42)', 4);
  drawBeam(0, 650, size * 0.6, 200, 'rgba(96, 165, 250, 0.35)', 3);
  drawBeam(size * 0.35, 180, size, 580, 'rgba(250, 204, 21, 0.35)', 3);

  // Spark burst top-right of price
  ctx.save();
  const sparkGrad = ctx.createRadialGradient(size * 0.84, 260, 4, size * 0.84, 260, 95);
  sparkGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  sparkGrad.addColorStop(0.3, 'rgba(249, 115, 22, 0.45)');
  sparkGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = sparkGrad;
  ctx.beginPath();
  ctx.arc(size * 0.84, 260, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Top Headline & Spec
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px Prompt, Inter, sans-serif';
  const topTitle = promo.title?.trim() || 'โปรโมชั่นพิเศษ Aker Tech Tire & Auto Center';
  const titleLines = wrapLines(ctx, topTitle, 940).slice(0, 1);
  ctx.fillText(titleLines[0], size / 2, 96);

  ctx.font = '700 50px Prompt, Inter, sans-serif';
  const specText = promo.productSpec?.trim() || promo.vehicleSegment || 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)';
  ctx.fillText(specText, size / 2, 166);
  ctx.restore();

  // 4. Giant Hero Price Line (e.g., "4 เส้น 15,599.-")
  const qtyText = promo.offerBadge?.trim() || promo.category || 'พิเศษ';
  const priceText = promo.promoPrice?.trim() || 'สอบถามราคา';

  ctx.save();
  ctx.font = '700 66px Prompt, Inter, sans-serif';
  const qtyW = ctx.measureText(qtyText).width;
  ctx.font = '800 112px Prompt, Inter, sans-serif';
  const priceW = ctx.measureText(priceText).width;
  const totalW = Math.min(qtyW + 28 + priceW, 980);
  const startX = (size - totalW) / 2;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  // Left qty/badge in white
  ctx.font = '700 64px Prompt, Inter, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText(qtyText, startX, 286);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(qtyText, startX, 286);

  // Right price in vibrant gold-orange gradient
  const priceX = startX + qtyW + 28;
  const maxPriceW = Math.max(980 - qtyW - 28, 260);
  ctx.font = '800 108px Prompt, Inter, sans-serif';
  const pGrad = ctx.createLinearGradient(0, 200, 0, 305);
  pGrad.addColorStop(0, '#fef08a');
  pGrad.addColorStop(0.5, '#fb923c');
  pGrad.addColorStop(1, '#ea580c');

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1e1b4b';
  ctx.strokeText(priceText, priceX, 294, maxPriceW);
  ctx.fillStyle = pGrad;
  ctx.fillText(priceText, priceX, 294, maxPriceW);
  ctx.restore();

  // 5. Split Pill Sub-banner ("ราคาพิเศษ | พร้อมเปลี่ยนให้เรียบร้อย")
  const pillW = 760;
  const pillH = 56;
  const pillX = (size - pillW) / 2;
  const pillY = 326;
  const leftPillW = 240;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 28);
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, leftPillW, pillH, [28, 28, 28, 28]);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Prompt, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ราคาพิเศษ', pillX + leftPillW / 2, pillY + 39);

  ctx.fillStyle = '#111827';
  ctx.font = '700 28px Prompt, Inter, sans-serif';
  const subCta = promo.cta?.trim() || 'พร้อมเปลี่ยนให้เรียบร้อย';
  ctx.fillText(subCta, pillX + leftPillW + (pillW - leftPillW) / 2, pillY + 38, pillW - leftPillW - 24);
  ctx.restore();

  // 6. Hero Product (Left)
  if (productImg) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 24;
    const boxW = 470;
    const boxH = 470;
    const scale = Math.min(boxW / productImg.width, boxH / productImg.height);
    const dw = productImg.width * scale;
    const dh = productImg.height * scale;
    ctx.drawImage(productImg, 60 + (boxW - dw) / 2, 425 + (boxH - dh) / 2, dw, dh);
    ctx.restore();
  } else if (!aiBgImg) {
    drawStylizedTire(ctx, 305, 675, 225);
  }

  // Product Badge Pill (e.g. "ยางใหม่ปี 26 จำนวนจำกัด")
  const prodBadge = promo.productBadge?.trim() || 'สินค้าคุณภาพ รับประกันศูนย์';
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 444, 240, 74, 37);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '600 22px Prompt, Inter, sans-serif';
  const badgeLines = wrapLines(ctx, prodBadge, 210).slice(0, 2);
  if (badgeLines.length === 1) {
    ctx.fillText(badgeLines[0], 176, 488);
  } else {
    ctx.fillText(badgeLines[0], 176, 474);
    ctx.fillText(badgeLines[1], 176, 502);
  }
  ctx.restore();

  // 7. Right-side Brand, Model & Compatible Cars
  const rightX = 565;
  const rightW = 445;

  // Brand yellow highlight bar
  const brandName = promo.productBrand?.trim() || 'AKER TECH PRO';
  ctx.save();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(rightX, 430, rightW, 64);
  ctx.fillStyle = '#111827';
  ctx.font = '800 38px Inter, Prompt, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brandName.toUpperCase(), rightX + rightW / 2, 476, rightW - 24);
  ctx.restore();

  // Model / Category subtitle
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px Prompt, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 8;
  ctx.fillText(promo.category || 'บริการมาตรฐานศูนย์', rightX + rightW / 2, 536, rightW);
  ctx.restore();

  // Compatible Car Models list cards
  const carsRaw = promo.compatibleCars?.trim() || 'รถญี่ปุ่น • รถยุโรป • รถ EV';
  const carList = carsRaw
    .split(/[,•\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  carList.forEach((car, idx) => {
    const cy = 576 + idx * 96;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rightX + 12, cy, rightW - 24, 76, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(rightX + 44, cy + 38, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px Prompt, Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(car, rightX + 68, cy + 47, rightW - 104);
    ctx.restore();
  });

  // 8. Bottom Footer Bar + Angled White Aker Tech Logo Wedge
  const footerY = size - 134;
  ctx.fillStyle = '#03081a';
  ctx.fillRect(0, footerY, size, 134);

  // Angled white corner on bottom-right
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(size - 360, size);
  ctx.lineTo(size - 300, footerY - 12);
  ctx.lineTo(size, footerY - 12);
  ctx.lineTo(size, size);
  ctx.closePath();
  ctx.fill();

  // Left footer info
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '700 32px Prompt, Inter, sans-serif';
  ctx.fillText('ศูนย์บริการ Fast Fit ครบวงจร', 40, footerY + 54);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 22px Prompt, Inter, sans-serif';
  ctx.fillText(
    promo.shopContact?.trim() || 'เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888',
    40,
    footerY + 98
  );

  // Right Aker Tech Logo Mark (real logo if loaded, fallback text)
  if (brandLogoImg) {
    ctx.save();
    // Crop the upper Aker Tech wordmark area of logo-aker.jpg cleanly
    const sx = brandLogoImg.width * 0.14;
    const sy = brandLogoImg.height * 0.22;
    const sw = brandLogoImg.width * 0.72;
    const sh = brandLogoImg.height * 0.30;
    ctx.drawImage(brandLogoImg, sx, sy, sw, sh, size - 292, footerY + 12, 268, 108);
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(size - 132, footerY + 54, 72, Math.PI * 1.15, Math.PI * 1.9);
    ctx.stroke();

    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 38px Inter, Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aker Tech', size - 155, footerY + 74);

    ctx.fillStyle = '#111827';
    ctx.font = '700 14px Inter, sans-serif';
    ctx.fillText('— TIRE & AUTO CENTER —', size - 155, footerY + 102);
    ctx.restore();
  }
}

export default function BannerCanvas({
  promo,
  onAttachBanner,
  onUploadImage,
  onUpdateField,
  onGenerateAiBg,
  onGenerateFullBanner,
  aiLoading,
}) {
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const productInputRef = useRef(null);
  const [productImgObj, setProductImgObj] = useState(null);
  const [aiBgImg, setAiBgImg] = useState(null);
  const [fullBannerImg, setFullBannerImg] = useState(null);
  const [brandLogoImg, setBrandLogoImg] = useState(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setBrandLogoImg(img);
    img.src = '/brand/logo-aker.jpg';
  }, []);

  const theme = BANNER_THEMES.find((t) => t.id === promo.bannerTheme) || BANNER_THEMES[0];
  const isLight = theme.id === 'clean-garage';
  const isAkerAd = theme.id === 'aker-ad-blue';

  useEffect(() => {
    if (!promo.productImageUrl) {
      setProductImgObj(null);
      return;
    }
    const img = new Image();
    img.onload = () => setProductImgObj(img);
    img.src = promo.productImageUrl;
  }, [promo.productImageUrl]);

  useEffect(() => {
    if (!promo.aiBackgroundUrl) {
      setAiBgImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setAiBgImg(img);
    img.src = promo.aiBackgroundUrl;
  }, [promo.aiBackgroundUrl]);

  useEffect(() => {
    if (!promo.aiFullBannerUrl) {
      setFullBannerImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setFullBannerImg(img);
    img.src = promo.aiFullBannerUrl;
  }, [promo.aiFullBannerUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 1080;
    canvas.width = size;
    canvas.height = size;

    if (fullBannerImg) {
      ctx.fillStyle = '#02081c';
      ctx.fillRect(0, 0, size, size);
      const scale = Math.min(size / fullBannerImg.width, size / fullBannerImg.height);
      const dw = fullBannerImg.width * scale;
      const dh = fullBannerImg.height * scale;
      ctx.drawImage(fullBannerImg, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return;
    }

    if (isAkerAd) {
      drawAkerAdBlue(ctx, size, promo, productImgObj, aiBgImg, brandLogoImg);
      return;
    }

    // Standard Clean Cards
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = isLight ? 0.08 : 0.14;
    ctx.beginPath();
    ctx.moveTo(size * 0.58, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, size * 0.48);
    ctx.lineTo(size * 0.42, size * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 0, size, 16);

    ctx.fillStyle = theme.accent;
    ctx.fillRect(72, 74, 14, 72);

    ctx.fillStyle = theme.text;
    ctx.font = '700 40px Prompt, Inter, sans-serif';
    ctx.fillText('AKER TECH', 106, 114);

    ctx.fillStyle = isLight ? '#4b5563' : '#9ca3af';
    ctx.font = '500 24px Prompt, Inter, sans-serif';
    ctx.fillText('TIRE & AUTO CENTER • ญี่ปุ่น • ยุโรป • EV', 106, 148);

    const catText = promo.category || 'โปรโมชั่นพิเศษ';
    ctx.font = '600 26px Prompt, Inter, sans-serif';
    const catWidth = Math.min(ctx.measureText(catText).width + 48, 420);
    ctx.fillStyle = isLight ? '#e2e8f0' : '#1e293b';
    ctx.beginPath();
    ctx.roundRect(72, 200, catWidth, 52, 26);
    ctx.fill();
    ctx.fillStyle = theme.text;
    ctx.fillText(catText, 96, 235);

    if (promo.offerBadge) {
      const badgeText = promo.offerBadge;
      ctx.font = '700 32px Prompt, Inter, sans-serif';
      const bw = Math.min(ctx.measureText(badgeText).width + 56, 936);
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.roundRect(72, 286, bw, 68, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(badgeText, 100, 331);
    }

    ctx.fillStyle = theme.text;
    ctx.font = '700 58px Prompt, Inter, sans-serif';
    const headlineY = promo.offerBadge ? 440 : 350;
    const lines = wrapLines(ctx, promo.title || 'โปรโมชั่นศูนย์บริการรถยนต์', 936).slice(0, 3);
    lines.forEach((line, idx) => {
      ctx.fillText(line, 72, headlineY + idx * 76);
    });

    const priceBoxY = 720;
    ctx.fillStyle = isLight ? '#ffffff' : 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(72, priceBoxY, 936, 156, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLight ? '#64748b' : '#cbd5e1';
    ctx.font = '500 26px Prompt, Inter, sans-serif';
    ctx.fillText(promo.vehicleSegment || 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)', 106, priceBoxY + 52);

    ctx.fillStyle = theme.accent;
    ctx.font = '700 56px Prompt, Inter, sans-serif';
    ctx.fillText(promo.promoPrice || 'สอบถามราคาพิเศษ', 106, priceBoxY + 122);

    if (promo.originalPrice) {
      ctx.fillStyle = isLight ? '#94a3b8' : '#64748b';
      ctx.font = '500 30px Prompt, Inter, sans-serif';
      const origText = `ปกติ ${promo.originalPrice}`;
      const origX = 970 - ctx.measureText(origText).width;
      ctx.fillText(origText, origX, priceBoxY + 116);
    }

    ctx.fillStyle = isLight ? '#111827' : '#090b0f';
    ctx.fillRect(0, size - 130, size, 130);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px Prompt, Inter, sans-serif';
    ctx.fillText(promo.cta || 'ทักแชทจองคิวเข้ารับบริการได้เลย', 72, size - 72);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '500 24px Prompt, Inter, sans-serif';
    const validText = promo.validUntil ? `หมดเขต ${promo.validUntil}` : 'Aker Tech Tire & Auto Center';
    ctx.fillText(validText, 72, size - 32);
  }, [promo, theme, isLight, isAkerAd, productImgObj, aiBgImg, fullBannerImg, brandLogoImg]);

  const handleAttachShopPhoto = async (url) => {
    const res = await fetch(url);
    const blob = await res.blob();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadImage(reader.result);
      }
    };
    reader.readAsDataURL(blob);
  };

  const handleUseBanner = () => {
    if (!canvasRef.current) return;
    onAttachBanner(canvasRef.current.toDataURL('image/png'));
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `aker-promo-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleFileChange = (e, targetCallback) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        targetCallback(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <div
        style={{
          padding: '0.9rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-default)',
          marginBlockEnd: '1rem',
        }}
      >
        <div className="form-field" style={{ marginBlockEnd: '0.65rem' }}>
          <label htmlFor="ai-design-brief">
            รายละเอียดให้ Gemini ออกแบบแบนเนอร์ทั้งหมด (พิมพ์สเปค, รุ่นสินค้า, ส่วนลด, ขนาด, วันหมดเขต)
          </label>
          <textarea
            id="ai-design-brief"
            style={{ minHeight: 96 }}
            placeholder="เช่น Dunlop sport MAXX LUX made in Japan&#10;ชุด 4 เส้น ส่วนลด 2,000 บาท ผ่อน 0% 10 เดือน&#10;ขนาด 225/50R18, 245/50R19&#10;หมดเขต 31 ธันวาคม 2569"
            value={promo.aiDesignBrief || ''}
            onChange={(e) => onUpdateField('aiDesignBrief', e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onGenerateFullBanner}
            disabled={aiLoading}
          >
            <Sparkles size={16} aria-hidden="true" />
            {aiLoading ? 'Gemini กำลังออกแบบแบนเนอร์...' : 'ให้ Gemini ออกแบบแบนเนอร์ทั้งหมด'}
          </button>
          {promo.aiFullBannerUrl && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onUpdateField('aiFullBannerUrl', '')}
            >
              <X size={14} aria-hidden="true" /> กลับไปใช้เทมเพลตแบนเนอร์
            </button>
          )}
        </div>
      </div>

      {isAkerAd && !promo.aiFullBannerUrl && (
        <div className="form-grid" style={{ marginBlockEnd: '1rem' }}>
          <div className="form-field">
            <label htmlFor="poster-spec">ขนาด / สเปคสินค้า (บรรทัดที่ 2)</label>
            <input
              id="poster-spec"
              type="text"
              placeholder="เช่น ขนาด 265/65R17"
              value={promo.productSpec || ''}
              onChange={(e) => onUpdateField('productSpec', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="poster-brand">ยี่ห้อ / รุ่นสินค้า (แถบเหลือง)</label>
            <input
              id="poster-brand"
              type="text"
              placeholder="เช่น DUNLOP GRANDTREK AT5"
              value={promo.productBrand || ''}
              onChange={(e) => onUpdateField('productBrand', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="poster-badge">ป้ายกำกับบนรูปสินค้า</label>
            <input
              id="poster-badge"
              type="text"
              placeholder="เช่น ยางใหม่ปี 26 จำนวนจำกัด"
              value={promo.productBadge || ''}
              onChange={(e) => onUpdateField('productBadge', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="poster-cars">รุ่นรถที่รองรับ (คั่นด้วยลูกน้ำ)</label>
            <input
              id="poster-cars"
              type="text"
              placeholder="เช่น Toyota Revo, Isuzu D-max, Ford Ranger"
              value={promo.compatibleCars || ''}
              onChange={(e) => onUpdateField('compatibleCars', e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="poster-contact">เวลาเปิด-ปิด &amp; เบอร์โทร (แถบล่าง)</label>
            <input
              id="poster-contact"
              type="text"
              placeholder="เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888"
              value={promo.shopContact || ''}
              onChange={(e) => onUpdateField('shopContact', e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="banner-controls">
        <button type="button" className="btn btn-primary btn-sm" onClick={handleUseBanner}>
          <Sparkles size={16} aria-hidden="true" />
          ใช้ภาพแบนเนอร์นี้ในโพสต์
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownload}>
          <Download size={16} aria-hidden="true" />
          ดาวน์โหลด PNG
        </button>
        {isAkerAd && !promo.aiFullBannerUrl && (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onGenerateAiBg}
              disabled={aiLoading}
            >
              <Sparkles size={16} style={{ color: 'var(--brand-red)' }} aria-hidden="true" />
              {aiLoading ? 'กำลังเจนภาพ AI...' : 'สร้างพื้นหลังด้วย Gemini AI'}
            </button>
            {promo.aiBackgroundUrl && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onUpdateField('aiBackgroundUrl', '')}
              >
                <X size={14} aria-hidden="true" /> ลบพื้นหลัง AI
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => productInputRef.current?.click()}
            >
              <PackagePlus size={16} aria-hidden="true" />
              อัปโหลดรูปสินค้า/ยาง
            </button>
            {promo.productImageUrl && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onUpdateField('productImageUrl', '')}
              >
                <X size={14} aria-hidden="true" /> ลบรูปสินค้า
              </button>
            )}
          </>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus size={16} aria-hidden="true" />
          อัปโหลดรูปโพสต์เอง
        </button>
        <input
          ref={productInputRef}
          type="file"
          accept="image/*"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}
          onChange={(e) => handleFileChange(e, (url) => onUpdateField('productImageUrl', url))}
          aria-label="อัปโหลดรูปสินค้าวางบนแบนเนอร์"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}
          onChange={(e) => handleFileChange(e, onUploadImage)}
          aria-label="อัปโหลดรูปภาพโปรโมชั่น"
        />
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          alignItems: 'center',
          marginBlockEnd: '0.85rem',
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          คลังภาพร้านจริง:
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleAttachShopPhoto('/brand/shop-banner.png')}
        >
          หน้าร้านเกษตร-นวมินทร์
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleAttachShopPhoto('/brand/service-room.jpg')}
        >
          ห้องบริการ
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleAttachShopPhoto('/brand/frontdesk.jpg')}
        >
          เคาน์เตอร์ต้อนรับ
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleAttachShopPhoto('/brand/check.jpg')}
        >
          จุดตรวจเช็ครถ
        </button>
      </div>

      <div className="banner-canvas-wrap">
        <canvas ref={canvasRef} aria-label="ตัวอย่างแบนเนอร์โปรโมชั่น Aker Tech" />
      </div>
    </div>
  );
}
