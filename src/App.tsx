import { useMemo, useState } from 'react'
import {
  calculateBinocularVision,
  calculateVision,
  formatDiopters,
  formatDistance,
  getBlurLabel,
  type BinocularCalculation,
  type FocusMode,
  type VisionCalculation,
} from './lib/opticsModel'
import './App.css'

type Eye = 'right' | 'left'
type ViewMode = Eye | 'both'
type TargetType = 'chart' | 'scene' | 'reading'

type IconName =
  | 'eye'
  | 'tune'
  | 'ruler'
  | 'glasses'
  | 'info'
  | 'refresh'
  | 'sparkles'
  | 'target'
  | 'arrow'
  | 'check'
  | 'book'
  | 'shield'

const eyeNames: Record<Eye, { short: string; label: string }> = {
  right: { short: 'OD', label: 'Mata kanan' },
  left: { short: 'OS', label: 'Mata kiri' },
}

const targetOptions: Array<{
  id: TargetType
  label: string
  description: string
}> = [
  { id: 'chart', label: 'Optotipe', description: 'Uji ketajaman' },
  { id: 'scene', label: 'Pemandangan', description: 'Detail & kontras' },
  { id: 'reading', label: 'Membaca', description: 'Teks sehari-hari' },
]

function rangeTrack(value: number, min: number, max: number) {
  const percentage = ((value - min) / (max - min)) * 100
  return {
    background: `linear-gradient(90deg, var(--teal) 0 ${percentage}%, #dbe7e3 ${percentage}% 100%)`,
  }
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  }

  switch (name) {
    case 'eye':
      return (
        <svg {...props}>
          <path d="M2.6 12s3.25-5.4 9.4-5.4 9.4 5.4 9.4 5.4-3.25 5.4-9.4 5.4S2.6 12 2.6 12Z" />
          <circle cx="12" cy="12" r="2.55" />
        </svg>
      )
    case 'tune':
      return (
        <svg {...props}>
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="8" cy="6" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="16" cy="12" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="10" cy="18" r="1.8" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'ruler':
      return (
        <svg {...props}>
          <path d="m4.8 16.8 12-12a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8l-12 12a2 2 0 0 1-2.8 0l-.6-.6a2 2 0 0 1 0-2.8Z" />
          <path d="m14.7 7.3 2 2M11.9 10.1l2 2M9.1 12.9l2 2M6.3 15.7l2 2" />
        </svg>
      )
    case 'glasses':
      return (
        <svg {...props}>
          <path d="M3.2 8.8h4.5a2 2 0 0 1 1.9 1.4l.65 2a2 2 0 0 1-1.9 2.6H6.1a2.6 2.6 0 0 1-2.5-2L2.8 10a1 1 0 0 1 .4-1.2ZM20.8 8.8h-4.5a2 2 0 0 0-1.9 1.4l-.65 2a2 2 0 0 0 1.9 2.6h2.25a2.6 2.6 0 0 0 2.5-2l.8-2.8a1 1 0 0 0-.4-1.2ZM10.3 10.7h3.4" />
        </svg>
      )
    case 'info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 10.8v5.2M12 7.8h.01" />
        </svg>
      )
    case 'refresh':
      return (
        <svg {...props}>
          <path d="M20 11a8.1 8.1 0 0 0-14.4-4.9L4 7.8" />
          <path d="M4 4.1v3.7h3.7M4 13a8.1 8.1 0 0 0 14.4 4.9l1.6-1.7" />
          <path d="M20 19.9v-3.7h-3.7" />
        </svg>
      )
    case 'sparkles':
      return (
        <svg {...props}>
          <path d="m12 3-1.15 4.05A4 4 0 0 1 8.05 9.85L4 11l4.05 1.15a4 4 0 0 1 2.8 2.8L12 19l1.15-4.05a4 4 0 0 1 2.8-2.8L20 11l-4.05-1.15a4 4 0 0 1-2.8-2.8L12 3ZM19 17v4M21 19h-4M5 3v4M7 5H3" />
        </svg>
      )
    case 'target':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
          <path d="M12 2v2M22 12h-2M12 22v-2M2 12h2" />
        </svg>
      )
    case 'arrow':
      return (
        <svg {...props}>
          <path d="M5 12h13M13 6l6 6-6 6" />
        </svg>
      )
    case 'check':
      return (
        <svg {...props}>
          <path d="m5 12 4.2 4.2L19 6.5" />
        </svg>
      )
    case 'book':
      return (
        <svg {...props}>
          <path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h3a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H7a2.5 2.5 0 0 0-2.5 2v-14.5ZM19.5 5.5A2.5 2.5 0 0 0 17 3h-3a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h3a2.5 2.5 0 0 1 2.5 2v-14.5Z" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 21s7-3.3 7-9.4V5.8L12 3 5 5.8v5.8C5 17.7 12 21 12 21Z" />
          <path d="m8.8 12 2.1 2.1 4.4-4.4" />
        </svg>
      )
  }
}

function VisionTarget({ target }: { target: TargetType }) {
  if (target === 'chart') {
    return (
      <div className="vision-target chart-target" role="img" aria-label="Bagan optotipe huruf">
        <div className="chart-topline">
          <span>VISUAL ACUITY</span>
          <span>6 m</span>
        </div>
        <div className="chart-main-row">
          <span className="optotype optotype-large">E</span>
          <div className="chart-lines">
            <span className="chart-line line-wide">C&nbsp;&nbsp; E&nbsp;&nbsp; F&nbsp;&nbsp; P</span>
            <span className="chart-line line-medium">T&nbsp;&nbsp; O&nbsp;&nbsp; Z&nbsp;&nbsp; L&nbsp;&nbsp; P</span>
            <span className="chart-line line-small">D&nbsp;&nbsp; E&nbsp;&nbsp; F&nbsp;&nbsp; P&nbsp;&nbsp; O&nbsp;&nbsp; T</span>
            <span className="chart-line line-tiny">L&nbsp;&nbsp; E&nbsp;&nbsp; O&nbsp;&nbsp; P&nbsp;&nbsp; Z&nbsp;&nbsp; D</span>
          </div>
        </div>
        <div className="chart-footerline">
          <span>kontras tinggi</span>
          <span>01&nbsp; 02&nbsp; 03&nbsp; 04</span>
        </div>
      </div>
    )
  }

  if (target === 'scene') {
    return (
      <div className="vision-target scene-target" role="img" aria-label="Ilustrasi pemandangan rumah dan pegunungan">
        <svg viewBox="0 0 640 410" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="scene-sky" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#c8ecf1" />
              <stop offset="0.68" stopColor="#e9f4e9" />
              <stop offset="1" stopColor="#f7e5c9" />
            </linearGradient>
            <linearGradient id="scene-field" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#89b88a" />
              <stop offset="1" stopColor="#527d68" />
            </linearGradient>
          </defs>
          <rect width="640" height="410" fill="url(#scene-sky)" />
          <circle cx="500" cy="82" r="42" fill="#f3b85b" opacity=".94" />
          <path d="M0 250 112 128l74 75 101-128 156 175 88-92 109 92v160H0Z" fill="#8ba3a3" />
          <path d="m0 276 120-88 82 62 98-98 130 124 91-68 119 68v134H0Z" fill="#668b84" />
          <path d="M0 294c105-36 198-31 294-4 109 31 205 27 346-22v142H0Z" fill="url(#scene-field)" />
          <path d="M326 410c3-58 22-111 68-160 31 39 51 91 55 160Z" fill="#dfb572" opacity=".88" />
          <path d="M385 180h138v128H385Z" fill="#f5d5a3" />
          <path d="m370 181 84-64 84 64Z" fill="#c6605e" />
          <path d="M437 229h34v79h-34Z" fill="#8e5d51" />
          <path d="M403 207h31v30h-31ZM478 207h31v30h-31Z" fill="#9bd0d2" stroke="#55767b" strokeWidth="5" />
          <path d="M105 306c0-53 25-91 54-91s54 38 54 91v65H105Z" fill="#426f62" />
          <circle cx="159" cy="192" r="57" fill="#4d806a" />
          <circle cx="116" cy="219" r="42" fill="#5b9073" />
          <circle cx="201" cy="225" r="42" fill="#5b9073" />
          <path d="M158 246v118" stroke="#825b44" strokeWidth="18" />
          <path d="M48 349c113-15 217-13 319 8 95 19 181 16 273-9" fill="none" stroke="#d2e3bd" strokeWidth="5" opacity=".72" />
        </svg>
        <div className="scene-tag">PAGI YANG TENANG</div>
      </div>
    )
  }

  return (
    <div className="vision-target reading-target" role="img" aria-label="Contoh teks bacaan">
      <div className="reading-kicker">CATATAN HARI INI</div>
      <h3>Melihat lebih dekat</h3>
      <p className="reading-lead">Detail kecil membantu kita memahami dunia.</p>
      <div className="reading-rule" />
      <p>
        Mata bekerja bersama otak untuk mengatur fokus. Jarak, cahaya, dan kontras
        dapat mengubah pengalaman melihat sehari-hari.
      </p>
      <div className="reading-columns">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="reading-signature">mata / simulasi edukasi</div>
    </div>
  )
}

interface VisionPanelProps {
  eye: Eye
  sphere: number
  result: VisionCalculation
  target: TargetType
  contrast: number
  corrected: boolean
  focusMode: FocusMode
}

function VisionPanel({
  eye,
  sphere,
  result,
  target,
  contrast,
  corrected,
  focusMode,
}: VisionPanelProps) {
  const label = eyeNames[eye]
  const visualScale = 1 + Math.min(result.blurPx / 520, 0.1)
  const visualStyle = {
    filter: `blur(${result.blurPx}px) contrast(${contrast}%) saturate(${0.9 + contrast / 1000})`,
    transform: `scale(${visualScale})`,
  }
  const status = getBlurLabel(result.blurPx)
  const isClear = status === 'Jelas'

  return (
    <article className={`vision-panel ${eye}`}>
      <header className="vision-panel-header">
        <div className="panel-eye-label">
          <span className={`eye-pip ${eye}`}>
            <Icon name="eye" size={15} />
          </span>
          <div>
            <span className="panel-eye-short">{label.short}</span>
            <strong>{label.label}</strong>
          </div>
        </div>
        <span className={`clarity-pill ${isClear ? 'clear' : 'blurred'}`}>
          <span className="clarity-dot" />
          {status}
        </span>
      </header>

      <div className="panel-prescription">
        <span>Sphere</span>
        <strong>{formatDiopters(sphere)} D</strong>
        <span className="prescription-divider">•</span>
        <span>{corrected ? 'koreksi aktif' : 'tanpa koreksi'}</span>
      </div>

      <div className="vision-stage">
        <div className="stage-glow" />
        <div className="target-render" style={visualStyle}>
          <VisionTarget target={target} />
        </div>
        <div className="stage-corner stage-corner-tl" />
        <div className="stage-corner stage-corner-br" />
        <span className="stage-distance">VIEW / SIMULASI</span>
      </div>

      <footer className="vision-panel-footer">
        <div>
          <span className="footer-stat-label">Sisa defokus</span>
          <strong>{result.residualDiopters.toFixed(2)} D</strong>
        </div>
        <div>
          <span className="footer-stat-label">
            {focusMode === 'adaptive' ? 'Beban akomodasi' : 'Perkiraan blur'}
          </span>
          <strong>
            {focusMode === 'adaptive'
              ? `${Math.round(result.accommodationEffort)}%`
              : `${Math.round(result.blurPx)} px`}
          </strong>
        </div>
      </footer>
    </article>
  )
}

interface BinocularPanelProps {
  leftSphere: number
  rightSphere: number
  result: BinocularCalculation
  target: TargetType
  contrast: number
  corrected: boolean
}

function BinocularPanel({
  leftSphere,
  rightSphere,
  result,
  target,
  contrast,
  corrected,
}: BinocularPanelProps) {
  const dominantLabel = eyeNames[result.dominantEye]
  const secondaryEye: Eye = result.dominantEye === 'right' ? 'left' : 'right'
  const secondaryBlur = secondaryEye === 'right' ? result.rightBlurPx : result.leftBlurPx
  const combinedStatus = getBlurLabel(result.combinedBlurPx)
  const isClear = combinedStatus === 'Jelas'
  const ghostOpacity = result.fusionQuality < 88 ? (100 - result.fusionQuality) / 260 : 0
  const mainStyle = {
    filter: `blur(${result.combinedBlurPx}px) contrast(${contrast}%) saturate(${0.9 + contrast / 1000})`,
    transform: `scale(${1 + Math.min(result.combinedBlurPx / 520, 0.1)})`,
  }
  const ghostStyle = {
    filter: `blur(${secondaryBlur}px) contrast(${contrast}%)`,
    opacity: ghostOpacity,
    transform: `translateX(${secondaryEye === 'left' ? '-5px' : '5px'}) scale(1.015)`,
  }

  return (
    <article className="vision-panel binocular-panel">
      <header className="vision-panel-header">
        <div className="panel-eye-label">
          <span className="eye-pip combined">
            <Icon name="target" size={15} />
          </span>
          <div>
            <span className="panel-eye-short">BIN</span>
            <strong>Gabungan dua mata</strong>
          </div>
        </div>
        <span className={`clarity-pill ${isClear ? 'clear' : 'blurred'}`}>
          <span className="clarity-dot" />
          Dominan {dominantLabel.short}
        </span>
      </header>

      <div className="panel-prescription">
        <span>Perspektif gabungan</span>
        <strong>{formatDiopters(rightSphere)} kanan</strong>
        <span className="prescription-divider">•</span>
        <strong>{formatDiopters(leftSphere)} kiri</strong>
        <span className="prescription-divider">•</span>
        <span>{corrected ? 'koreksi aktif' : 'tanpa koreksi'}</span>
      </div>

      <div className="vision-stage binocular-stage">
        <div className="stage-glow" />
        <div className="binocular-ghost" style={ghostStyle} aria-hidden="true">
          <VisionTarget target={target} />
        </div>
        <div className="target-render binocular-main" style={mainStyle}>
          <VisionTarget target={target} />
        </div>
        <div className="fusion-badge">
          <span className="fusion-badge-dot" />
          fokus utama: {dominantLabel.label.toLowerCase()}
        </div>
        <div className="stage-corner stage-corner-tl" />
        <div className="stage-corner stage-corner-br" />
        <span className="stage-distance">BIN / APPROXIMATION</span>
      </div>

      <footer className="vision-panel-footer binocular-footer">
        <div>
          <span className="footer-stat-label">Kualitas fusi perkiraan</span>
          <strong>{Math.round(result.fusionQuality)}%</strong>
        </div>
        <div>
          <span className="footer-stat-label">Akomodasi bersama</span>
          <strong>{result.sharedAccommodation ? `${result.sharedAccommodation.toFixed(2)} D` : 'nonaktif'}</strong>
        </div>
      </footer>
    </article>
  )
}

function App() {
  const [prescriptions, setPrescriptions] = useState<Record<Eye, number>>({
    right: 1,
    left: 7,
  })
  const [viewMode, setViewMode] = useState<ViewMode>('both')
  const [target, setTarget] = useState<TargetType>('chart')
  const [corrected, setCorrected] = useState(false)
  const [focusMode, setFocusMode] = useState<FocusMode>('illustrative')
  const [distanceCm, setDistanceCm] = useState(60)
  const [contrast, setContrast] = useState(100)
  const [pupilMm, setPupilMm] = useState(4)
  const [age, setAge] = useState(6)
  const [showInfo, setShowInfo] = useState(false)

  const resultByEye = useMemo(
    () => ({
      right: calculateVision({
        sphere: prescriptions.right,
        corrected,
        distanceCm,
        focusMode,
        age,
        pupilMm,
      }),
      left: calculateVision({
        sphere: prescriptions.left,
        corrected,
        distanceCm,
        focusMode,
        age,
        pupilMm,
      }),
    }),
    [age, corrected, distanceCm, focusMode, prescriptions, pupilMm],
  )

  const binocularResult = useMemo(
    () =>
      calculateBinocularVision({
        rightSphere: prescriptions.right,
        leftSphere: prescriptions.left,
        corrected,
        distanceCm,
        focusMode,
        age,
        pupilMm,
      }),
    [age, corrected, distanceCm, focusMode, prescriptions, pupilMm],
  )

  const visibleEyes: Eye[] = viewMode === 'both' ? ['right', 'left'] : [viewMode]
  const difference = Math.abs(prescriptions.left - prescriptions.right)
  const distanceInsight = distanceCm >= 300
    ? `Pada ${formatDistance(distanceCm)}, objek tergolong jauh. Mode ilustrasi tetap menampilkan efek resep; aktifkan akomodasi untuk melihat kemungkinan usaha fokus anak.`
    : 'Semakin dekat objek, semakin besar kebutuhan akomodasi. Bandingkan hasilnya dengan mode akomodasi aktif.'
  const maximumPower = Math.max(prescriptions.left, prescriptions.right, 1)

  const updateSphere = (eye: Eye, rawValue: string) => {
    const parsed = Number.parseFloat(rawValue)
    if (Number.isNaN(parsed)) return

    const quarterDiopter = Math.round(parsed * 4) / 4
    setPrescriptions((current) => ({
      ...current,
      [eye]: Math.min(15, Math.max(-15, quarterDiopter)),
    }))
  }

  const resetSimulation = () => {
    setPrescriptions({ right: 1, left: 7 })
    setViewMode('both')
    setTarget('chart')
    setCorrected(false)
    setFocusMode('illustrative')
    setDistanceCm(60)
    setContrast(100)
    setPupilMm(4)
    setAge(6)
  }

  return (
    <div className="app-shell">
      <header className="topbar page-container">
        <a className="brand" href="#top" aria-label="Mata Lab beranda">
          <span className="brand-mark">
            <Icon name="eye" size={20} />
          </span>
          <span className="brand-name">
            MATA<span>LAB</span>
          </span>
          <span className="brand-version">01</span>
        </a>
        <nav className="top-navigation" aria-label="Navigasi utama">
          <a className="active" href="#simulasi">
            Simulasi
          </a>
          <a href="#guide">Cara kerja</a>
        </nav>
        <button className="header-info-button" type="button" onClick={() => setShowInfo((value) => !value)}>
          <Icon name="info" size={16} />
          <span>Tentang simulasi</span>
        </button>
      </header>

      <main id="top">
        <section className="hero page-container">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              LAB VISUAL <span>•</span> SIMULASI EDUKASI
            </div>
            <h1>
              Melihat dari
              <br />
              <em>dua perspektif.</em>
            </h1>
            <p className="hero-description">
              Eksplorasi sederhana tentang bagaimana perbedaan resep mata dapat
              memengaruhi detail, fokus, dan ketajaman visual sehari-hari.
            </p>
            <div className="hero-meta">
              <span className="live-dot" />
              <span>Simulasi interaktif</span>
              <span className="meta-separator">/</span>
              <span>Tanpa data tersimpan</span>
            </div>
          </div>

          <div className="profile-card">
            <div className="profile-card-top">
              <div>
                <span className="card-overline">PROFIL SAAT INI</span>
                <strong>Resep penglihatan</strong>
              </div>
              <span className="profile-icon"><Icon name="sparkles" size={17} /></span>
            </div>
            <div className="profile-values">
              <div>
                <span className="profile-eye-name">KIRI <small>OS</small></span>
                <strong>{formatDiopters(prescriptions.left)}</strong>
              </div>
              <div className="profile-values-divider" />
              <div>
                <span className="profile-eye-name">KANAN <small>OD</small></span>
                <strong>{formatDiopters(prescriptions.right)}</strong>
              </div>
            </div>
            <div className="profile-meter" aria-label={`Perbedaan resep ${difference.toFixed(2)} dioptri`}>
              <span
                className="profile-meter-left"
                style={{ width: `${Math.max(9, (prescriptions.left / maximumPower) * 100)}%` }}
              />
              <span
                className="profile-meter-right"
                style={{ width: `${Math.max(9, (prescriptions.right / maximumPower) * 100)}%` }}
              />
            </div>
            <div className="profile-footer">
              <span>Selisih resep</span>
              <strong>{difference.toFixed(2)} D</strong>
            </div>
          </div>
        </section>

        {showInfo && (
          <section className="info-banner page-container" aria-live="polite">
            <div className="info-banner-icon"><Icon name="info" size={18} /></div>
            <div>
              <strong>Simulasi ini bersifat edukasi.</strong>
              <p>
                Nilai resep tidak dapat menentukan ketajaman penglihatan secara pasti.
                Akomodasi, silinder, usia, dan kondisi mata turut berpengaruh.
              </p>
            </div>
            <button type="button" className="banner-close" onClick={() => setShowInfo(false)} aria-label="Tutup informasi">
              ×
            </button>
          </section>
        )}

        <section id="simulasi" className="workspace page-container">
          <aside className="control-panel">
            <div className="control-panel-heading">
              <div>
                <span className="section-kicker">KONTROL</span>
                <h2>Atur simulasi</h2>
              </div>
              <button className="icon-button" type="button" onClick={resetSimulation} aria-label="Atur ulang simulasi" title="Atur ulang">
                <Icon name="refresh" size={17} />
              </button>
            </div>

            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label"><Icon name="eye" size={15} /> Resep mata</span>
                <span className="unit-label">dioptri</span>
              </div>
              <div className="prescription-grid">
                {(['left', 'right'] as Eye[]).map((eye) => {
                  const info = eyeNames[eye]
                  const value = prescriptions[eye]
                  return (
                    <label className={`prescription-input-card ${eye}`} key={eye}>
                      <span className="prescription-card-heading">
                        <span className={`mini-eye-dot ${eye}`} />
                        <span>{info.label}</span>
                        <small>{info.short}</small>
                      </span>
                      <span className="number-input-wrap">
                        <span className="number-sign">{value >= 0 ? '+' : ''}</span>
                        <input
                          aria-label={`Sphere ${info.label}`}
                          type="number"
                          min="-15"
                          max="15"
                          step="0.25"
                          value={value}
                          onChange={(event) => updateSphere(eye, event.target.value)}
                        />
                        <span className="number-unit">D</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label"><Icon name="target" size={15} /> Sudut pandang</span>
              </div>
              <div className="view-mode-grid">
                {(['both', 'left', 'right'] as ViewMode[]).map((mode) => {
                  const label = mode === 'both' ? 'Dua mata' : eyeNames[mode].label.replace('Mata ', '')
                  const icon = mode === 'both' ? '✦' : mode === 'left' ? 'L' : 'R'
                  return (
                    <button
                      className={`view-mode-button ${viewMode === mode ? 'selected' : ''}`}
                      key={mode}
                      type="button"
                      aria-pressed={viewMode === mode}
                      onClick={() => setViewMode(mode)}
                    >
                      <span className="view-mode-icon">{icon}</span>
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label"><Icon name="glasses" size={16} /> Koreksi</span>
              </div>
              <div className="segmented-control">
                <button
                  className={!corrected ? 'selected' : ''}
                  type="button"
                  aria-pressed={!corrected}
                  onClick={() => setCorrected(false)}
                >
                  Tanpa kacamata
                </button>
                <button
                  className={corrected ? 'selected' : ''}
                  type="button"
                  aria-pressed={corrected}
                  onClick={() => setCorrected(true)}
                >
                  Dengan koreksi
                </button>
              </div>
            </div>

            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label"><Icon name="sparkles" size={15} /> Model fokus</span>
              </div>
              <div className="focus-mode-list">
                <button
                  className={`focus-mode-option ${focusMode === 'illustrative' ? 'selected' : ''}`}
                  type="button"
                  onClick={() => setFocusMode('illustrative')}
                >
                  <span className="radio-mark" />
                  <span>
                    <strong>Ilustrasi blur</strong>
                    <small>Tanpa akomodasi, agar beda resep terlihat</small>
                  </span>
                </button>
                <button
                  className={`focus-mode-option ${focusMode === 'adaptive' ? 'selected' : ''}`}
                  type="button"
                  onClick={() => setFocusMode('adaptive')}
                >
                  <span className="radio-mark" />
                  <span>
                    <strong>Akomodasi aktif</strong>
                    <small>Perkiraan usaha fokus anak</small>
                  </span>
                </button>
              </div>
            </div>

            {focusMode === 'adaptive' && (
              <div className="control-block compact-control">
                <div className="range-label-row">
                  <label htmlFor="age-range">Usia simulasi</label>
                  <output>{age} tahun</output>
                </div>
                <input
                  id="age-range"
                  className="range-input"
                  type="range"
                  min="3"
                  max="18"
                  step="1"
                  value={age}
                  style={rangeTrack(age, 3, 18)}
                  onChange={(event) => setAge(Number(event.target.value))}
                />
                <div className="range-scale"><span>3 th</span><span>18 th</span></div>
              </div>
            )}

            <div className="control-block compact-control">
              <div className="range-label-row">
                <label htmlFor="distance-range"><Icon name="ruler" size={15} /> Jarak objek</label>
                <output>{formatDistance(distanceCm)}</output>
              </div>
              <input
                id="distance-range"
                className="range-input"
                type="range"
                min="30"
                max="600"
                step="10"
                value={distanceCm}
                style={rangeTrack(distanceCm, 30, 600)}
                onChange={(event) => setDistanceCm(Number(event.target.value))}
              />
              <div className="range-scale"><span>30 cm</span><span>6 m</span></div>
            </div>

            <div className="control-block compact-control">
              <div className="range-label-row">
                <label htmlFor="contrast-range">Kontras layar</label>
                <output>{contrast}%</output>
              </div>
              <input
                id="contrast-range"
                className="range-input"
                type="range"
                min="45"
                max="120"
                step="5"
                value={contrast}
                style={rangeTrack(contrast, 45, 120)}
                onChange={(event) => setContrast(Number(event.target.value))}
              />
            </div>

            <div className="control-block compact-control">
              <div className="range-label-row">
                <label htmlFor="pupil-range">Ukuran pupil</label>
                <output>{pupilMm.toFixed(1)} mm</output>
              </div>
              <input
                id="pupil-range"
                className="range-input"
                type="range"
                min="2.5"
                max="6"
                step="0.5"
                value={pupilMm}
                style={rangeTrack(pupilMm, 2.5, 6)}
                onChange={(event) => setPupilMm(Number(event.target.value))}
              />
              <div className="range-scale"><span>2.5 mm</span><span>6 mm</span></div>
            </div>

            <div className="control-block target-block">
              <div className="control-label-row">
                <span className="control-label"><Icon name="book" size={15} /> Target visual</span>
              </div>
              <div className="target-options">
                {targetOptions.map((option) => (
                  <button
                    className={`target-option ${target === option.id ? 'selected' : ''}`}
                    key={option.id}
                    type="button"
                    aria-pressed={target === option.id}
                    onClick={() => setTarget(option.id)}
                  >
                    <span className={`target-option-symbol ${option.id}`}>
                      {option.id === 'chart' ? 'E' : option.id === 'scene' ? '◒' : 'Aa'}
                    </span>
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sidebar-disclaimer">
              <Icon name="shield" size={17} />
              <p>Gunakan sebagai gambaran umum, bukan pengganti pemeriksaan mata.</p>
            </div>
          </aside>

          <div className="preview-column">
            <div className="preview-heading">
              <div>
                <span className="section-kicker">LIVE VIEW / {formatDistance(distanceCm)}</span>
                <h2>
                  {viewMode === 'both'
                    ? 'Gabungan & perbandingan'
                    : `Perspektif ${eyeNames[viewMode].label.toLowerCase()}`}
                </h2>
              </div>
              <div className="preview-status">
                <span className="live-dot" />
                <span>{corrected ? 'Koreksi aktif' : 'Tanpa koreksi'}</span>
              </div>
            </div>

            <div className={`vision-grid ${viewMode === 'both' ? 'dual' : 'single'}`}>
              {viewMode === 'both' && (
                <BinocularPanel
                  leftSphere={prescriptions.left}
                  rightSphere={prescriptions.right}
                  result={binocularResult}
                  target={target}
                  contrast={contrast}
                  corrected={corrected}
                />
              )}
              {visibleEyes.map((eye) => (
                <VisionPanel
                  key={eye}
                  eye={eye}
                  sphere={prescriptions[eye]}
                  result={resultByEye[eye]}
                  target={target}
                  contrast={contrast}
                  corrected={corrected}
                  focusMode={focusMode}
                />
              ))}
            </div>

            <div className="preview-note">
              <div className="preview-note-icon"><Icon name="info" size={16} /></div>
              <p>
                <strong>{distanceCm >= 300 ? 'Untuk jarak jauh:' : 'Yang perlu diperhatikan:'}</strong>{' '}
                {distanceInsight} Penglihatan asli juga dipengaruhi kemampuan fokus dan otak; panel gabungan di atas adalah pendekatan visualnya.
              </p>
            </div>
          </div>
        </section>

        <section id="guide" className="guide-section page-container">
          <div className="guide-intro">
            <span className="section-kicker">CARA MENGGUNAKAN</span>
            <h2>Mulai dari hal<br /><em>yang sederhana.</em></h2>
            <p>Gunakan layar pada jarak yang nyaman, lalu bandingkan tiap perspektif.</p>
            <a className="text-link" href="#simulasi">
              Kembali ke simulasi <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className="guide-steps">
            <div className="guide-step">
              <span className="step-number">01</span>
              <div>
                <h3>Pilih perspektif</h3>
                <p>Lihat mata kiri dan kanan secara terpisah untuk memahami perbedaannya.</p>
              </div>
              <span className="step-check"><Icon name="check" size={14} /></span>
            </div>
            <div className="guide-step">
              <span className="step-number">02</span>
              <div>
                <h3>Atur jarak & target</h3>
                <p>Coba chart, pemandangan, dan teks pada jarak yang berbeda.</p>
              </div>
              <span className="step-check"><Icon name="check" size={14} /></span>
            </div>
            <div className="guide-step">
              <span className="step-number">03</span>
              <div>
                <h3>Bandingkan koreksi</h3>
                <p>Aktifkan koreksi untuk melihat bagaimana resep membantu fokus.</p>
              </div>
              <span className="step-check"><Icon name="check" size={14} /></span>
            </div>
          </div>
        </section>

        <section className="safety-callout page-container">
          <div className="safety-callout-icon"><Icon name="shield" size={20} /></div>
          <div>
            <strong>Catatan untuk orang tua</strong>
            <p>
              Simulasi ini tidak mengukur ketajaman penglihatan dan tidak menentukan resep
              kacamata. Untuk anak, ikuti resep dokter mata dan jadwal kontrol yang diberikan.
            </p>
          </div>
          <span className="safety-label">EDUKASI SAJA</span>
        </section>
      </main>

      <footer className="footer page-container">
        <span className="footer-brand"><span className="footer-mark"><Icon name="eye" size={14} /></span> MATA LAB</span>
        <span>Eksperimen visual untuk memahami, bukan mendiagnosis.</span>
        <span>© 2025</span>
      </footer>
    </div>
  )
}

export default App
