import { GraduationCap } from 'lucide-react';

interface TechBrand {
  name: string;
  logo: string;
  alt: string;
}

const TECH_PLATFORMS: TechBrand[] = [
  {
    name: 'Google',
    logo: '/assets/logos/tech_google.svg',
    alt: 'Google logo',
  },
  {
    name: 'Microsoft',
    logo: '/assets/logos/tech_microsoft.svg',
    alt: 'Microsoft logo',
  },
  {
    name: 'Amazon Web Services (AWS)',
    logo: '/assets/logos/tech_aws.svg',
    alt: 'Amazon Web Services logo',
  },
  {
    name: 'Adobe',
    logo: '/assets/logos/tech_adobe.svg',
    alt: 'Adobe logo',
  },
  {
    name: 'Oracle',
    logo: '/assets/logos/tech_oracle.svg',
    alt: 'Oracle logo',
  },
  {
    name: 'NVIDIA',
    logo: '/assets/logos/tech_nvidia.svg',
    alt: 'NVIDIA logo',
  },
  {
    name: 'Infosys',
    logo: '/assets/logos/tech_infosys.svg',
    alt: 'Infosys logo',
  },
  {
    name: 'TCS',
    logo: '/assets/logos/tech_tcs.svg',
    alt: 'Tata Consultancy Services logo',
  },
  {
    name: 'Wipro',
    logo: '/assets/logos/tech_wipro.svg',
    alt: 'Wipro logo',
  },
  {
    name: 'Zoho',
    logo: '/assets/logos/tech_zoho_alt.png',
    alt: 'Zoho logo',
  },
  {
    name: 'Accenture',
    logo: '/assets/logos/tech_accenture.svg',
    alt: 'Accenture logo',
  },
  {
    name: 'HCLTech',
    logo: '/assets/logos/tech_hcltech.svg',
    alt: 'HCLTech logo',
  },
  {
    name: 'Capgemini',
    logo: '/assets/logos/tech_capgemini.svg',
    alt: 'Capgemini logo',
  },
];

interface CollegeItem {
  name: string;
  shortTag: string;
  logo?: string;
}

const ACADEMIC_INSTITUTIONS: CollegeItem[] = [
  {
    name: 'IIT Madras',
    shortTag: 'Chennai · IIT Institution',
    logo: '/assets/logos/edu_iit_madras.svg',
  },
  {
    name: 'IIT Bombay',
    shortTag: 'Mumbai · IIT Institution',
    logo: '/assets/logos/edu_iit_bombay.svg',
  },
  {
    name: 'IIT Delhi',
    shortTag: 'New Delhi · IIT Institution',
    logo: '/assets/logos/edu_iit_delhi.svg',
  },
  {
    name: 'SRM Institute of Science & Technology',
    shortTag: 'Kattankulathur · Tamil Nadu',
    logo: '/assets/logos/edu_srm.svg',
  },
  {
    name: 'Jadavpur University',
    shortTag: 'Kolkata · West Bengal',
    logo: '/assets/logos/edu_jadavpur.svg',
  },
  {
    name: 'Kalinga Institute of Industrial Technology (KIIT)',
    shortTag: 'Bhubaneswar · Odisha',
    logo: '/assets/logos/edu_kiit.svg',
  },
  {
    name: 'KPR Institute of Engineering & Technology',
    shortTag: 'Coimbatore · Tamil Nadu',
  },
  {
    name: 'NIT Tiruchirappalli',
    shortTag: 'Trichy · Institute of National Importance',
    logo: '/assets/logos/edu_nitt.svg',
  },
  {
    name: 'Vellore Institute of Technology (VIT)',
    shortTag: 'Vellore · Tamil Nadu',
    logo: '/assets/logos/edu_vit.svg',
  },
];

export function TechnologiesMarqueeSection() {
  return (
    <section
      id="technologies"
      className="py-16 bg-white border-t border-[#ECE8F0]"
      aria-labelledby="technologies-heading"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 mb-10 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#9A144A] font-semibold mb-2">
          Industry Ecosystems
        </p>
        <h2
          id="technologies-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D1326] uppercase"
        >
          TECHNOLOGIES &amp; PLATFORMS
        </h2>
        <p className="text-sm text-[#475569] max-w-2xl mx-auto mt-2 leading-relaxed">
          Modern cloud environments, enterprise tooling, and engineering stacks learners gain hands-on familiarity with during project execution.
        </p>
      </div>

      <div className="codex-marquee-wrap relative overflow-hidden py-3">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-white to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-white to-transparent z-10"
          aria-hidden="true"
        />

        <div className="codex-marquee-track codex-marquee-logos items-center">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="inline-flex items-center gap-4 sm:gap-5 pr-4 sm:pr-5"
              aria-hidden={dup === 1}
            >
              {TECH_PLATFORMS.map((brand) => (
                <div
                  key={`${dup}-${brand.name}`}
                  title={brand.name}
                  className="group w-[176px] sm:w-[196px] h-[84px] rounded-2xl border border-[#ECE8F0] bg-white px-5 py-4 flex items-center justify-center shadow-2xs hover:border-[#C2185B]/45 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 shrink-0"
                >
                  <img
                    src={brand.logo}
                    alt={dup === 0 ? brand.alt : ''}
                    loading="lazy"
                    decoding="async"
                    className="max-h-9 max-w-[132px] w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className="max-w-3xl mx-auto px-5 text-center text-[11px] text-[#64748B] mt-6">
        Trademarks and brand logos belong to their respective owners and reflect technologies referenced in modern software engineering. No official partnership, sponsorship, or endorsement is implied.
      </p>
    </section>
  );
}

export function AcademicReachSection() {
  return (
    <section
      id="academic-reach"
      className="py-18 bg-[#FDF7FA] border-t border-[#F3DCE7]"
      aria-labelledby="academic-reach-heading"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 mb-11 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#9A144A] font-semibold mb-2">
          Academic Reach
        </p>
        <h2
          id="academic-reach-heading"
          className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D1326] mb-3"
        >
          Empowering Student Learners Across Colleges &amp; Technical Campuses
        </h2>
        <p className="text-[#475569] text-base max-w-2xl mx-auto leading-relaxed">
          Learners across universities, autonomous engineering institutes, and technical campuses build verified project portfolios through our virtual internship tracks.
        </p>
      </div>

      <div className="codex-marquee-wrap relative overflow-hidden py-3">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-[#FDF7FA] to-transparent z-10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-[#FDF7FA] to-transparent z-10"
          aria-hidden="true"
        />

        <div className="codex-marquee-track-reverse codex-marquee-logos items-center">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="inline-flex items-center gap-4 sm:gap-5 pr-4 sm:pr-5"
              aria-hidden={dup === 1}
            >
              {ACADEMIC_INSTITUTIONS.map((college) => (
                <div
                  key={`${dup}-${college.name}`}
                  className="group w-[268px] sm:w-[292px] h-[104px] rounded-2xl border border-[#ECE8F0] bg-white px-4 py-3.5 flex items-center gap-3.5 shadow-sm hover:border-[#C2185B]/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 shrink-0"
                >
                  <div className="w-14 h-14 rounded-xl bg-white border border-[#ECE8F0] p-1.5 flex items-center justify-center shrink-0">
                    {college.logo ? (
                      <img
                        src={college.logo}
                        alt={dup === 0 ? `${college.name} emblem` : ''}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full rounded-lg bg-[#FDF2F6] text-[#9A144A] flex items-center justify-center">
                        <GraduationCap className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="text-xs sm:text-[13px] font-bold text-[#0D1326] leading-snug line-clamp-2">
                      {college.name}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate mt-1">
                      {college.shortTag}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className="max-w-3xl mx-auto px-5 text-center text-[11px] text-[#64748B] mt-6">
        Logos and names represent colleges attended by individual student learners and do not imply official institutional partnerships or endorsements.
      </p>
    </section>
  );
}
