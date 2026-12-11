import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Award,
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  Layers,
  Mail,
  Network,
  Router,
  Server,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  ACCENT_HEX_MAP,
  AccentColor,
  ACHIEVEMENT,
  CISCO_CERTIFICATE,
  LightboxMedia,
  PROFILE,
  ProjectItem,
  SKILL_GROUPS,
  TechFilterState,
  TOOLS_AND_PLATFORMS,
} from '../data/portfolioData';
import { useTheme } from '../context/ThemeContext';
import { SectionHeading } from './SectionHeading';
import { TkjIdentityCard } from './TkjIdentityCard';
import { ProjectCarousel } from './ProjectCarousel';
import { copyTextToClipboard } from '../utils/copyTextToClipboard';

const NETWORK_ACCENT_HEX_MAP: Record<AccentColor, string> = {
  blue: '#2685FF',
  red: '#37DFFF',
  yellow: '#36D982',
  green: '#36D982',
};

interface HomeSectionsProps {
  projectFilter: 'utama' | 'semua' | 'eksperimen';
  onChangeFilter: (filter: 'utama' | 'semua' | 'eksperimen') => void;
  techFilter: TechFilterState | null;
  onClearTechFilter: () => void;
  onSwitchToAllProjects: () => void;
  visibleProjects: ProjectItem[];
  onOpenProjectDetail: (slug: string) => void;
  onOpenLightbox: (media: LightboxMedia) => void;
  onOpenNetworkLab: () => void;
}

export const HomeSections: React.FC<HomeSectionsProps> = ({
  projectFilter,
  onChangeFilter,
  techFilter,
  onClearTechFilter,
  onSwitchToAllProjects,
  visibleProjects,
  onOpenProjectDetail,
  onOpenLightbox,
  onOpenNetworkLab,
}) => {
  const { isNetworkMode } = useTheme();
  const [emailCopyStatus, setEmailCopyStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const shouldReduceMotion = Boolean(useReducedMotion());
  const accentMap = isNetworkMode ? NETWORK_ACCENT_HEX_MAP : ACCENT_HEX_MAP;

  const handleCopyEmail = async () => {
    const copied = await copyTextToClipboard(PROFILE.email);
    setEmailCopyStatus(copied ? 'success' : 'error');
    window.setTimeout(() => setEmailCopyStatus('idle'), 2500);
  };

  return (
    <>
      {/* TENTANG SAYA */}
      <section id="tentang" className="border-t border-[var(--line)] py-16 sm:py-24">
        <div className="mx-auto w-[min(1120px,calc(100%-32px))]">
          <SectionHeading title="Tentang saya" color={accentMap.blue} sectionKey="tentang" />

          <div className="mt-8 grid grid-cols-1 items-start gap-8 md:grid-cols-12 md:gap-12">
            <div className="md:col-span-5">
              <TkjIdentityCard />
            </div>

            <div className="space-y-4 md:col-span-7">
              {PROFILE.aboutSections.map((section) => (
                <article key={section.heading} data-gsap-fade>
                  <h3 className="text-base font-bold text-[var(--text)]">{section.heading}</h3>
                  <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                    {section.text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* KEAHLIAN & TOOLS */}
      <section id="skill" className="border-t border-[var(--line)] py-16 sm:py-24">
        <div className="mx-auto w-[min(1120px,calc(100%-32px))]">
          <SectionHeading title="Keahlian" color={accentMap.red} sectionKey="keahlian" />

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {SKILL_GROUPS.map((group, idx) => {
              const Icon =
                group.id === 'networking'
                  ? Network
                  : group.id === 'network-devices'
                    ? Router
                    : group.id === 'operating-systems'
                      ? Server
                      : Layers;

              return (
                <motion.article
                  key={group.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 46, scale: 0.975 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.14 }}
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : { y: -4, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.95, delay: idx * 0.12, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="theme-surface-transition relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-6 transition-[border-color,background-color,box-shadow] duration-200 hover:border-[var(--action)]/60 hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className="absolute left-0 right-0 top-0 h-[3px] transition-colors duration-300"
                    style={{ backgroundColor: accentMap[group.accent] }}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-[var(--text)]" aria-hidden="true" />
                      <h3 className="text-lg font-extrabold text-[var(--text)]">{group.title}</h3>
                    </div>
                    <span className="text-xs font-medium text-[var(--muted)]">{group.roleTag}</span>
                  </div>

                  <ul className="mt-4 space-y-3">
                    {group.items.map((item) => (
                      <li key={item.name}>
                        <p className="text-sm font-bold text-[var(--text)]">{item.name}</p>
                        <p className="text-xs text-[var(--muted)]">{item.detail}</p>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              );
            })}
          </div>

          {/* Tools & Platform */}
          <div className="mt-10 border-t border-[var(--line)] pt-6">
            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-4 sm:gap-4">
              {TOOLS_AND_PLATFORMS.map((tool, idx) => (
                <motion.div
                  key={tool.name}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.16 }}
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : { y: -2, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.85, delay: idx * 0.09, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-3 transition-colors hover:border-[var(--action)]/60"
                >
                  <p className="text-xs text-[var(--muted)]">{tool.category}</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--text)]">{tool.name}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PROJECT SHOWCASE */}
      <section id="project" className="border-t border-[var(--line)] py-16 sm:py-24">
        <div className="mx-auto w-[min(1120px,calc(100%-32px))]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <SectionHeading
                title="Project & Studi Kasus"
                color={accentMap.yellow}
                sectionKey="project"
              />
              <p data-gsap-fade className="max-w-[54ch] text-sm text-[var(--muted)] sm:text-base">
                Mulai dari Network Lab edukatif yang interaktif, lalu jelajahi proyek web dan game
                latihan yang tetap menjadi bagian dari perjalanan belajar saya.
              </p>
            </div>

            <div
              data-gsap-fade
              role="group"
              aria-label="Filter kategori project"
              className="grid w-full grid-cols-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 sm:inline-flex sm:w-auto sm:shrink-0 sm:self-start"
            >
              {[
                { key: 'utama' as const, label: 'Utama (3)' },
                { key: 'semua' as const, label: 'Semua (4)' },
                { key: 'eksperimen' as const, label: 'Eksperimen (1)' },
              ].map((tab) => {
                const isActive = !techFilter && projectFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onChangeFilter(tab.key)}
                    aria-pressed={isActive}
                    className={`min-h-[38px] whitespace-nowrap rounded-lg px-2 py-2 text-center text-[11px] font-bold transition-colors sm:min-h-0 sm:shrink-0 sm:px-3.5 sm:text-xs ${
                      isActive
                        ? 'bg-[var(--bg)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <motion.article
            initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.65 }}
            aria-labelledby="network-lab-feature-title"
            className="mt-8 grid gap-6 rounded-3xl border border-[var(--action)]/40 bg-[var(--surface)]/95 p-5 shadow-sm sm:p-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-center"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
                Simulasi interaktif · Network Mode
              </p>
              <h3
                id="network-lab-feature-title"
                className="mt-2 text-xl font-extrabold tracking-tight text-[var(--text)] sm:text-2xl"
              >
                Network Lab: Topologi &amp; Alur Protokol
              </h3>
              <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                Jelajahi peran perangkat jaringan, jalur paket, serta konsep DHCP, DNS, TCP, dan NAT
                melalui simulasi yang sudah tersedia di Network Mode.
              </p>
              <div className="mt-4 flex flex-wrap gap-2" aria-label="Topik dalam simulasi">
                {['MikroTik Gateway', 'VLAN 10', 'DHCP · DNS · NAT', 'Debian 12', 'CLI read-only'].map(
                  (topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--muted)]"
                    >
                      {topic}
                    </span>
                  )
                )}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
                Alamat IP dan konfigurasi pada lab adalah skenario edukatif, bukan dokumentasi
                jaringan fisik atau hasil pengujian lapangan.
              </p>
            </div>

            <div className="w-full lg:max-w-[320px]">
              <figure>
                <svg
                  viewBox="0 0 360 176"
                  role="img"
                  aria-labelledby="network-lab-diagram-title network-lab-diagram-description"
                  className="h-auto w-full"
                >
                  <title id="network-lab-diagram-title">Skema topologi Network Lab</title>
                  <desc id="network-lab-diagram-description">
                    Simulasi alur dari WAN ke router MikroTik dan switch, lalu ke client, server,
                    serta access point.
                  </desc>
                  <g
                    fill="none"
                    stroke="var(--action)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity=".65"
                    strokeWidth="2"
                  >
                    <path d="M180 32v15M180 75v15M180 118v8H58v11M180 126v11M180 126h122v11" />
                  </g>
                  <g
                    fill="var(--surface)"
                    stroke="var(--action)"
                    strokeWidth="1.5"
                  >
                    <rect x="143" y="4" width="74" height="28" rx="8" />
                    <rect x="130" y="47" width="100" height="28" rx="8" />
                    <rect x="142" y="90" width="76" height="28" rx="8" />
                    <rect x="12" y="137" width="92" height="27" rx="8" />
                    <rect x="134" y="137" width="92" height="27" rx="8" />
                    <rect x="256" y="137" width="92" height="27" rx="8" />
                  </g>
                  <g
                    fill="var(--text)"
                    fontFamily="sans-serif"
                    fontSize="12"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    <text x="180" y="22">WAN</text>
                    <text x="180" y="65">MikroTik</text>
                    <text x="180" y="108">Switch</text>
                    <text x="58" y="154">Client</text>
                    <text x="180" y="154">Server</text>
                    <text x="302" y="154">Access Point</text>
                  </g>
                </svg>
                <figcaption className="mt-1 text-center text-[11px] text-[var(--muted)]">
                  Skema topologi pada simulasi edukatif
                </figcaption>
              </figure>

              <button
                type="button"
                onClick={onOpenNetworkLab}
                className="m3-btn mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--action)] px-5 text-sm font-bold text-[var(--on-action)] transition-colors hover:bg-[var(--action-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--action)]"
              >
                <Network className="h-4 w-4" aria-hidden="true" />
                <span>Buka Network Lab</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.article>

          {techFilter && (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="font-medium text-[var(--muted)]">Filter teknologi:</span>
                <span className="rounded-md bg-[var(--action)]/12 px-2 py-0.5 font-mono font-bold text-[var(--action)]">
                  {techFilter.tech}
                </span>
                <span className="text-[var(--muted)]">
                  · {visibleProjects.length} proyek lain ditemukan (selain{' '}
                  <span className="font-semibold text-[var(--text)]">{techFilter.sourceTitle}</span>)
                </span>
              </div>

              <button
                type="button"
                onClick={onClearTechFilter}
                className="m3-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--text)] hover:bg-[var(--surface-elevated)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hapus filter</span>
              </button>
            </div>
          )}

          {visibleProjects.length > 0 ? (
            <ProjectCarousel
              projects={visibleProjects}
              activeTechFilter={techFilter?.tech ?? null}
              onOpenDetail={onOpenProjectDetail}
              onPreviewScreenshot={(shot) =>
                onOpenLightbox({
                  title: shot.projectTitle,
                  caption: shot.label,
                  src: shot.src,
                  alt: shot.alt,
                })
              }
            />
          ) : (
            <div className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center">
              <p className="text-base font-extrabold text-[var(--text)] sm:text-lg">
                Belum ada proyek lain yang menggunakan{' '}
                <span className="font-mono text-[var(--action)]">{techFilter?.tech}</span>
              </p>
              <p className="mx-auto mt-2 max-w-[50ch] text-sm text-[var(--muted)]">
                Saat ini hanya{' '}
                <span className="font-semibold text-[var(--text)]">{techFilter?.sourceTitle}</span>{' '}
                yang menggunakan teknologi tersebut di daftar portofolio ini.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onSwitchToAllProjects}
                  className="m3-btn inline-flex min-h-[40px] items-center rounded-full bg-[var(--action)] px-5 text-xs font-bold text-[var(--on-action)] hover:brightness-110 sm:text-sm"
                >
                  Tampilkan Semua Proyek
                </button>
                {techFilter && (
                  <button
                    type="button"
                    onClick={() => onOpenProjectDetail(techFilter.excludeSlug)}
                    className="m3-btn inline-flex min-h-[40px] items-center rounded-full border border-[var(--line)] bg-[var(--bg)] px-5 text-xs font-bold text-[var(--text)] hover:border-[var(--text)] sm:text-sm"
                  >
                    Kembali ke {techFilter.sourceTitle}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* PENCAPAIAN & SERTIFIKAT */}
      <section id="pencapaian" className="border-t border-[var(--line)] py-16 sm:py-24">
        <div className="mx-auto w-[min(1120px,calc(100%-32px))]">
          <SectionHeading
            title="Pencapaian & Sertifikat"
            color={accentMap.green}
            sectionKey="pencapaian"
          />

          <div className="mt-8 space-y-6">
            {/* 1. Cisco Networking Academy — Networking Basics */}
            <motion.article
              initial={shouldReduceMotion ? false : { opacity: 0, y: 48, scale: 0.975 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14 }}
              whileHover={
                shouldReduceMotion
                  ? undefined
                  : { y: -4, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }
              }
              transition={
                shouldReduceMotion ? { duration: 0 } : { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
              }
              className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 transition-[border-color,box-shadow] duration-200 hover:border-[var(--action)]/45 hover:shadow-md sm:gap-8 sm:p-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--muted)]">
                  <Award
                    className="h-4 w-4 shrink-0 text-[#1a73e8] dark:text-[#8ab4f8]"
                    aria-hidden="true"
                  />
                  <span>Cisco Networking Academy</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{CISCO_CERTIFICATE.issuedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{CISCO_CERTIFICATE.totalHours}</span>
                </div>

                <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text)]">
                  {CISCO_CERTIFICATE.title.split(' — ')[0]}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  {CISCO_CERTIFICATE.summary}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                  <span className="font-semibold text-[var(--text)]">Materi:</span>{' '}
                  {CISCO_CERTIFICATE.skillsLine}
                </p>

                <dl className="mt-5 space-y-2.5 border-t border-[var(--line)] pt-5 text-xs sm:text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Nama di Sertifikat</dt>
                    <dd className="font-semibold text-[var(--text)]">
                      {CISCO_CERTIFICATE.recipientName}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Institusi</dt>
                    <dd className="text-right font-semibold text-[var(--text)]">
                      {PROFILE.school}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Instruktur</dt>
                    <dd className="text-right font-semibold text-[var(--text)]">
                      {CISCO_CERTIFICATE.instructor}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-7">
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.01 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onOpenLightbox(CISCO_CERTIFICATE.previewImage)}
                  className="group block w-full text-left"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-white transition-colors group-hover:border-[var(--action)]">
                    <img
                      src={CISCO_CERTIFICATE.previewImage.src}
                      alt={CISCO_CERTIFICATE.previewImage.alt}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </div>
                </motion.button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-[var(--text)]">
                    Sertifikat Kelulusan{' '}
                    <span className="font-normal text-[var(--muted)]">
                      · Klik gambar untuk perbesar
                    </span>
                  </p>

                  <a
                    href={CISCO_CERTIFICATE.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--text)] no-underline hover:border-[var(--text)] hover:bg-[var(--surface-elevated)]"
                  >
                    <span>Buka PDF Sertifikat</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.article>

            {/* 2. Data Detective Bootcamp 2026 — SBM ITB */}
            <motion.article
              initial={shouldReduceMotion ? false : { opacity: 0, y: 48, scale: 0.975 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14 }}
              whileHover={
                shouldReduceMotion
                  ? undefined
                  : { y: -4, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.95, delay: 0.1, ease: [0.16, 1, 0.3, 1] }
              }
              className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 transition-[border-color,box-shadow] duration-200 hover:border-[var(--action)]/45 hover:shadow-md sm:gap-8 sm:p-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-5">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--muted)]">
                  <Award className="h-4 w-4 shrink-0 text-[#34a853]" aria-hidden="true" />
                  <span>SSBDA SBM ITB · 12 Sep – 7 Nov 2026</span>
                </div>

                <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text)]">
                  Data Detective Bootcamp 2026
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  Menyelesaikan 6 modul pelatihan Business Analytics (Marketing, Finance, dan
                  Dashboard) hingga wisuda di SBM ITB, Bandung.
                </p>

                <dl className="mt-6 space-y-2.5 border-t border-[var(--line)] pt-5 text-xs sm:text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Status</dt>
                    <dd className="font-semibold text-[var(--text)]">Certificate of Completion</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Nama di Sertifikat</dt>
                    <dd className="font-semibold text-[var(--text)]">Tim Gokfive</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--muted)]">Penyelenggara</dt>
                    <dd className="font-semibold text-[var(--text)]">SSBDA Lab, SBM ITB</dd>
                  </div>
                </dl>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 lg:col-span-7">
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onOpenLightbox(ACHIEVEMENT.documents[0])}
                  className="group text-left sm:col-span-8"
                >
                  <div className="aspect-[16/11] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)] transition-colors group-hover:border-[var(--action)]">
                    <img
                      src={ACHIEVEMENT.documents[0].src}
                      alt={ACHIEVEMENT.documents[0].alt}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--text)]">
                    Sertifikat Kelulusan{' '}
                    <span className="font-normal text-[var(--muted)]">· Klik untuk perbesar</span>
                  </p>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onOpenLightbox(ACHIEVEMENT.documents[1])}
                  className="group text-left sm:col-span-4"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)] transition-colors group-hover:border-[var(--action)]">
                    <img
                      src={ACHIEVEMENT.documents[1].src}
                      alt={ACHIEVEMENT.documents[1].alt}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--text)]">Wisuda SBM ITB</p>
                </motion.button>
              </div>
            </motion.article>
          </div>
        </div>
      </section>

      {/* KONTAK */}
      <section
        id="kontak"
        className="relative overflow-x-clip border-t border-[var(--line)] py-16 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="dot-grid-canvas pointer-events-none absolute inset-0 -z-10"
        />
        <div className="mx-auto grid w-[min(1120px,calc(100%-32px))] grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionHeading title="Mari terhubung" color={accentMap.blue} sectionKey="kontak" />
            <p
              data-gsap-fade
              className="max-w-[44ch] text-sm leading-relaxed text-[var(--muted)] sm:text-base"
            >
              Terbuka untuk berdiskusi seputar jaringan komputer, desain UI/UX di Figma, maupun
              latihan pembuatan website. Anda dapat menghubungi saya langsung melalui email atau
              Instagram di samping.
            </p>
          </div>

          <div className="flex flex-col justify-center gap-6 border-t border-[var(--line)] pt-8 md:col-span-7 md:border-t-0 md:border-l md:pl-10 md:pt-0">
            <div
              data-gsap-fade
              className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-6"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--muted)]">Email Aktif</p>
                <p className="mt-1 break-all font-mono text-sm font-bold text-[var(--text)] sm:break-normal sm:text-base">
                  {PROFILE.email}
                </p>
              </div>

              <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="m3-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--action)] px-4 text-xs font-bold text-[var(--on-action)] no-underline hover:brightness-110 sm:min-h-[42px] sm:flex-none sm:text-sm"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Kirim Email</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="m3-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--text)] hover:border-[var(--text)] sm:min-h-[42px] sm:flex-none sm:text-sm"
                >
                  {emailCopyStatus === 'success' ? (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-[#34a853]" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : emailCopyStatus === 'error' ? (
                    <>
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#ea4335]" aria-hidden="true" />
                      <span>Gagal menyalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
                <span className="sr-only" role="status" aria-live="polite">
                  {emailCopyStatus === 'success'
                    ? 'Alamat email berhasil disalin.'
                    : emailCopyStatus === 'error'
                      ? 'Email tidak dapat disalin. Silakan salin alamat secara manual.'
                      : ''}
                </span>
              </div>
            </div>

            <div data-gsap-fade className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--muted)]">Instagram</p>
                <p className="mt-1 font-mono text-sm font-bold text-[var(--text)] sm:text-base">
                  {PROFILE.instagram.handle}
                </p>
              </div>

              <a
                href={PROFILE.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="m3-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--text)] no-underline hover:border-[var(--text)] sm:min-h-[42px] sm:w-auto sm:text-sm"
              >
                <Instagram className="h-4 w-4 shrink-0 text-[#ea4335]" aria-hidden="true" />
                <span>Buka Instagram</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
