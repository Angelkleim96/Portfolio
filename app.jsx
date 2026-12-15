const { useState, useEffect, useRef, useCallback } = React;
const PROJECTS = window.PROJECTS;
const HOME_DATA = window.HOME_DATA;

const VALID_PAGES = ['home', 'projects', 'project', 'contacts'];
const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700">
      <rect width="100%" height="100%" fill="#0d1020"/>
      <text x="50%" y="50%" fill="#7a86a8" font-family="Inter,sans-serif"
        font-size="28" text-anchor="middle" dominant-baseline="middle">
        Изображение недоступно
      </text>
    </svg>`
  );

/* ---------- Хелперы ---------- */
function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { page: 'home' };
  const [page, id] = raw.split('/');

  if (!VALID_PAGES.includes(page)) return { page: 'notfound' };

  if (page === 'project') {
    const numId = Number(id);
    if (!Number.isFinite(numId) || !PROJECTS.some((p) => p.id === numId)) {
      return { page: 'notfound' };
    }
    return { page, id: numId };
  }
  return { page };
}

/* ---------- SafeImage ---------- */
function SafeImage({ src, alt = '', className = '', onClick, ...rest }) {
  const [state, setState] = useState('loading');
  const [currentSrc, setCurrentSrc] = useState(src);

  useEffect(() => {
    setState('loading');
    setCurrentSrc(src);
  }, [src]);

  return (
    <div className={`safe-img ${className} ${state}`} onClick={onClick}>
      {state === 'loading' && <span className="safe-img-skeleton" aria-hidden="true" />}
      <img
        src={state === 'error' ? FALLBACK_IMG : currentSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setState('ready')}
        onError={() => setState('error')}
        {...rest}
      />
    </div>
  );
}

/* ---------- RevealOnScroll ---------- */
function RevealOnScroll({ children, as: Tag = 'div', className = '', delay = 0, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    const inViewport = rect.top < window.innerHeight * 0.9 && rect.bottom > 0;

    if (inViewport) {
      const t = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(t);
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'visible' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* ---------- Navbar ---------- */
function Navbar({ route, go }) {
  const [open, setOpen] = useState(false);
  const isActive = (p) => route.page === p || (p === 'projects' && route.page === 'project');
  const nav = (path) => { setOpen(false); go(path); };

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="navbar">
      <div className="nav-inner">
        <button className="logo" onClick={() => nav('/')}>
          <img src="img/sk.png" alt="" className="logo-mark" />
          <span>Angelina</span>
        </button>
        <button
          className={`burger ${open ? 'is-open' : ''}`}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span /><span /><span />
        </button>
        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <button className={isActive('home') ? 'active' : ''} onClick={() => nav('/')}>Главная</button>
          <button className={isActive('projects') ? 'active' : ''} onClick={() => nav('/projects')}>Проекты</button>
          <button className={isActive('contacts') ? 'active' : ''} onClick={() => nav('/contacts')}>Контакты</button>
        </nav>
      </div>
    </header>
  );
}

/* ---------- ScrollTop ---------- */
function ScrollTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button className="scroll-top" aria-label="Наверх"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
  );
}

/* ---------- Lightbox ---------- */
function Lightbox({ src, onClose }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [src, onClose]);

  if (!src) return null;
  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true">
      <img src={src} alt="" onClick={(e) => e.stopPropagation()}
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h, classList } = e.target;
          classList.toggle('tall', h > w);
          classList.toggle('wide', w > h * 2.5);
        }} />
      <button className="lb-close" onClick={onClose} aria-label="Закрыть">×</button>
    </div>
  );
}

/* ---------- Modal (всплывающее окно) ---------- */
function Modal({ open, onClose, title, text }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Закрыть">×</button>
        <h3>{title}</h3>
        <p>{text}</p>
        <button className="btn primary" onClick={onClose}>Хорошо</button>
      </div>
    </div>
  );
}

/* ============================================================
   HOME PAGE
   ============================================================ */

function CaseBlock({ item, index }) {
  const isReverse = index % 2 === 1;
  return (
    <RevealOnScroll className={`case ${isReverse ? 'case-reverse' : ''}`}>
      <div className="case-content">
        <h2 className="case-title">{item.title}</h2>
        <p className="case-desc">{item.desc}</p>
        <a href={`#/project/${item.id}`} className="btn primary">
          Смотреть
        </a>
      </div>
      <div className="case-image">
        <SafeImage src={item.image} alt={item.title} />
      </div>
    </RevealOnScroll>
  );
}

function ServiceItem({ item }) {
  return (
    <RevealOnScroll className="service-item">
      <div className="service-info">
        <h3>{item.title}</h3>
        <p>{item.desc}</p>
      </div>
      <div className="service-price">
        <span>{item.price}</span>
        <a href="#/contacts" className="btn ghost">Оставить заявку</a>
      </div>
    </RevealOnScroll>
  );
}

function SkillCard({ item }) {
  return (
    <RevealOnScroll className="skill-card">
      <div className="skill-card-header">
        <span>{item.title}</span>
        <span>{item.num}</span>
      </div>
      <h4>{item.desc}</h4>
    </RevealOnScroll>
  );
}

function AbilityCard({ item }) {
  return (
    <RevealOnScroll className="skill-card">
      <div className="skill-card-header">
        <span>{item.title}</span>
        <span>{item.icon}</span>
      </div>
      <h4>{item.desc}</h4>
    </RevealOnScroll>
  );
}

function Home({ go }) {
  const [modalOpen, setModalOpen] = useState(false);
  const data = HOME_DATA;
  
  return (
    <div className="home-page">

      {/* HERO */}
      <section className="hero-section">
        <div className="hero-bg-image" />
        <div className="hero-meta">
          <span className="hero-year">{data.year}</span>
          <span className="hero-author">
            <strong>{data.author}</strong>
            <span>/ {data.studio}</span>
          </span>
        </div>

        <div className="hero-inner">
          <RevealOnScroll as="span" className="hero-label">веб</RevealOnScroll>
          <RevealOnScroll as="h1" className="hero-title" delay={80}>Дизайнер</RevealOnScroll>
          <RevealOnScroll as="p" className="hero-subtitle" delay={160}>
            Разработка продающего дизайна сайтов под ключ с учетом целевой
            аудитории и поставленных задач.
          </RevealOnScroll>
          <RevealOnScroll className="hero-actions" delay={240}>
            <button className="btn primary" onClick={() => go('/contacts')}>
              Связаться 
            </button>
            <button className="btn ghost" onClick={() => go('/projects')}>
              Кейсы
            </button>
            <a href="https://t.me/angelkleim" target="_blank" rel="noreferrer" className="btn-telegram" title="Telegram">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/>
              </svg>
            </a>
          </RevealOnScroll>
        </div>
      </section>

      {/* ОБО МНЕ */}
      <section className="about-me-section">
        <RevealOnScroll as="span" className="section-label">{`{Обо мне}`}</RevealOnScroll>
        <div className="about-me-grid">
          <RevealOnScroll className="about-me-content">
            <h2>{data.about.title}</h2>
            {data.about.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </RevealOnScroll>
          <RevealOnScroll className="about-me-photo" delay={120}>
            <SafeImage src={data.about.photo} alt="Ангелина" />
          </RevealOnScroll>
        </div>
      </section>

      {/* КЕЙСЫ */}
      <section className="portfolio-section">
        <RevealOnScroll as="span" className="section-label">{`{Кейсы}`}</RevealOnScroll>
        {data.cases.map((item, i) => (
          <CaseBlock key={item.id} item={item} index={i} />
        ))}
      </section>

      {/* УСЛУГИ */}
      <section className="services-section">
        <RevealOnScroll as="span" className="section-label">{`{Услуги}`}</RevealOnScroll>
        {data.services.map((item, i) => (
          <ServiceItem key={i} item={item} />
        ))}
      </section>

      {/* НАВЫКИ */}
      <section className="about-section">
        <RevealOnScroll as="span" className="section-label">{`{Навыки}`}</RevealOnScroll>
        <RevealOnScroll as="h2" className="heading-font" delay={80}>Мои навыки</RevealOnScroll>
        <div className="skills-grid">
          {data.skills.map((item, i) => <SkillCard key={i} item={item} />)}
        </div>
      </section>

      {/* ЧТО Я УМЕЮ */}
      <section className="what-i-can-do">
        <RevealOnScroll as="h2" className="heading-font">Что я умею?</RevealOnScroll>
        <RevealOnScroll as="p" className="case-desc case-desc-wide" delay={80}>
          Создаю сайты и лендинги с современным дизайном, удобной навигацией
          и продуманной структурой. Разрабатываю интерфейсы, которые привлекают
          внимание, повышают доверие к бренду и превращают посетителей в клиентов.
          Работаю как с одностраничными, так и с многостраничными сайтами под ключ.
        </RevealOnScroll>
        <div className="skills-grid">
          {data.abilities.map((item, i) => <AbilityCard key={i} item={item} />)}
        </div>
      </section>

      {/* ЗАЯВКА */}
      <section className="contacts-section" id="contacts">
        <div>
          <RevealOnScroll as="span" className="section-label">{`{Заявка}`}</RevealOnScroll>
          <RevealOnScroll as="h2" className="contact-title" delay={80}>Обсудим ваш проект?</RevealOnScroll>
          <RevealOnScroll as="p" className="contact-desc" delay={120}>
            Заполните форму ниже и я отвечу на все интересующие Вас вопросы
          </RevealOnScroll>

          <RevealOnScroll as="form" className="contact-form-new" delay={160}
            onSubmit={(e) => {
              e.preventDefault();
              setModalOpen(true);
            }}>
            <input type="text" placeholder="Ваше имя" required />
            <input type="email" placeholder="Электронная почта" required />
            <input type="text" placeholder="Ник в Telegram / WhatsApp" />
            <label className="checkbox-group">
              <input type="checkbox" required />
              <span>Согласие на обработку персональных данных</span>
            </label>
            <button type="submit" className="btn primary" style={{ width: 'fit-content', marginTop: 10 }}>
              Отправить
            </button>
          </RevealOnScroll>
        </div>

        <div className="contact-info">
          <RevealOnScroll as="a" href="https://t.me/angelkleim" target="_blank" rel="noreferrer" className="social-link">
            Telegram: @angelkleim
          </RevealOnScroll>
          <RevealOnScroll as="a" href="https://instagram.com/angelkleim96" target="_blank" rel="noreferrer" className="social-link" delay={80}>
            Instagram: @angelkleim96
          </RevealOnScroll>
        </div>
      </section>

      {/* ФУТЕР-БАННЕР */}
      <section className="footer-banner">
        <RevealOnScroll as="h2">
          Давайте создадим проект <span>вместе</span>
        </RevealOnScroll>
        <RevealOnScroll as="p" delay={80}>
          Свяжитесь со мной в любом мессенджере или оставьте свои контактные
          данные — я напишу вам в течение 1 рабочего дня
        </RevealOnScroll>
        <div className="footer-icons">
          <a href="https://t.me/angelkleim" target="_blank" rel="noreferrer" className="footer-icon">✈</a>
          <a href="https://instagram.com/angelkleim96" target="_blank" rel="noreferrer" className="footer-icon" aria-label="Instagram">◎</a>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Спасибо за заявку!"
        text="Я свяжусь с вами в ближайшее время."
      />
    </div>
  );
}

/* ============================================================
   PROJECTS
   ============================================================ */
function Projects({ go }) {
  return (
    <section className="section">
      <h2 className="section-title">Проекты</h2>
      <p className="section-lead">Пять избранных работ. Нажми, чтобы узнать подробнее.</p>
      <div className="projects-grid">
        {PROJECTS.map((p, i) => (
          <RevealOnScroll
            key={p.id}
            as="article"
            className="project-card"
            delay={i * 80}
          >
            <div
              className="card-clickable"
              role="link"
              tabIndex={0}
              onClick={() => go(`/project/${p.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  go(`/project/${p.id}`);
                }
              }}
            >
              <div className="card-cover">
                <SafeImage src={p.images[0]} alt={p.title} />
                <span className="card-year">{p.year}</span>
              </div>
              <div className="card-body">
                <h3>{p.title}</h3>
                <p>{p.short}</p>
                <span className="card-more">Подробнее →</span>
              </div>
            </div>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}

/* ============================================================
   PROJECT DETAIL
   ============================================================ */
function ProjectDetail({ id, go }) {
  const idx = PROJECTS.findIndex((p) => p.id === id);
  const project = PROJECTS[idx];
  const [lb, setLb] = useState(null);

  if (!project) {
    return <NotFound go={go} />;
  }

  const prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(idx + 1) % PROJECTS.length];

  return (
    <section className="section project-detail">
      <button className="back-link" onClick={() => go('/projects')}>← Все проекты</button>

      <header className="pd-header">
        <h1>{project.title}</h1>
        <div className="pd-meta">
          <span>{project.year}</span>
          {project.team && <span>Команда: {project.team.join(', ')}</span>}
        </div>
        <p className="pd-short">{project.short}</p>
      </header>

      <RevealOnScroll className="pd-block"><h3>О проекте</h3><p>{project.description}</p></RevealOnScroll>

      {project.client && (
        <RevealOnScroll className="pd-block"><h3>Заказчик</h3><p>{project.client}</p></RevealOnScroll>
      )}

      <RevealOnScroll className="pd-block">
        <h3>Галерея</h3>
        <div className="gallery">
          {project.images.map((src, i) => (
            <SafeImage
              key={i}
              src={src}
              alt={`${project.title} — ${i + 1}`}
              className="gallery-item"
              onClick={() => setLb(src)}
            />
          ))}
        </div>
      </RevealOnScroll>

      {project.video && (
        <RevealOnScroll className="pd-block">
          <h3>Видео</h3>
          <video src={project.video} controls preload="metadata" className="pd-video" />
        </RevealOnScroll>
      )}

      {project.tools && (
        <RevealOnScroll className="pd-block">
          <h3>Программное обеспечение и инструменты</h3>
          <ul className="tags">{project.tools.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </RevealOnScroll>
      )}

      {project.research && (
        <RevealOnScroll className="pd-block"><h3>Исследование / аналитика</h3><p>{project.research}</p></RevealOnScroll>
      )}

      {project.sketches && project.sketches.length > 0 && (
        <RevealOnScroll className="pd-block">
          <h3>Эскизы и прототипы</h3>
          <div className="gallery small">
            {project.sketches.map((src, i) => (
              <SafeImage key={i} src={src} alt="" className="gallery-item" onClick={() => setLb(src)} />
            ))}
          </div>
        </RevealOnScroll>
      )}

      {project.graphics && project.graphics.length > 0 && (
        <RevealOnScroll className="pd-block">
          <h3>Сопроводительная графика и анимация</h3>
          <ul>{project.graphics.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </RevealOnScroll>
      )}

      {project.links && project.links.length > 0 && (
        <RevealOnScroll className="pd-block">
          <h3>Ссылки</h3>
          <ul className="links">
            {project.links.map((l, i) => (
              <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>
            ))}
          </ul>
        </RevealOnScroll>
      )}

      <nav className="pd-nav">
        <button className="btn ghost" onClick={() => go(`/project/${prev.id}`)}>← {prev.title}</button>
        <button className="btn ghost" onClick={() => go(`/project/${next.id}`)}>{next.title} →</button>
      </nav>

      <Lightbox src={lb} onClose={() => setLb(null)} />
    </section>
  );
}

/* ============================================================
   NOT FOUND
   ============================================================ */
function NotFound({ go }) {
  return (
    <section className="section notfound">
      <h1>404</h1>
      <p className="section-lead">Такой страницы нет или проект не найден.</p>
      <div className="hero-actions">
        <button className="btn primary" onClick={() => go('/')}>На главную</button>
        <button className="btn ghost" onClick={() => go('/projects')}>К проектам</button>
      </div>
    </section>
  );
}

/* ============================================================
   CONTACTS (отдельная страница)
   ============================================================ */
function Contacts() {
  const [modalOpen, setModalOpen] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    setModalOpen(true);
  };

  return (
    <section className="section">
      <h2 className="section-title">Контакты</h2>
      <p className="section-lead">Открыта для сотрудничества и интересных проектов.</p>

      <div className="contacts-grid">
        <RevealOnScroll className="contact-card">
          <h3>Прямая связь</h3>
          <ul className="contact-list">
            <li><span>Email:</span> <a href="mailto:pukhalskaya_2015@mail.ru">pukhalskaya_2015@mail.ru</a></li>
            <li><span>Телефон:</span> <a href="tel:+79040000000">+7 (904) 000-00-00</a></li>
            <li><span>Telegram:</span> <a href="https://t.me/angelkleim" target="_blank" rel="noreferrer">@angelkleim</a></li>
            <li><span>WhatsApp:</span> <a href="https://wa.me/79040000000" target="_blank" rel="noreferrer">+7 904 000-00-00</a></li>
          </ul>

          <h3 className="mt">Соцсети и платформы</h3>
          <ul className="contact-list">
            <li><a href="https://github.com/" target="_blank" rel="noreferrer">GitHub ↗</a></li>
            <li><a href="https://behance.net/" target="_blank" rel="noreferrer">Behance ↗</a></li>
            <li><a href="https://dribbble.com/" target="_blank" rel="noreferrer">Dribbble ↗</a></li>
          </ul>
        </RevealOnScroll>

        <RevealOnScroll className="contact-form" as="form" delay={120} onSubmit={onSubmit}>
          <h3>Обратная связь</h3>
          <label>Имя <input type="text" required placeholder="Как к вам обращаться?" /></label>
          <label>Email <input type="email" required placeholder="you@example.com" /></label>
          <label>Сообщение <textarea rows="5" required placeholder="Расскажите о задаче..." /></label>
          <button type="submit" className="btn primary">Отправить</button>
        </RevealOnScroll>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Спасибо за заявку!"
        text="Я свяжусь с вами в ближайшее время."
      />
    </section>
  );
}

/* ============================================================
   APP
   ============================================================ */
function App() {
  const [route, setRoute] = useState(parseHash());

  useEffect(() => {
    const onHash = () => {
      const next = parseHash();
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (path) => {
    if (window.location.hash === `#${path}`) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = path;
  };

  return (
    <>
      <div className="cosmic-bg" aria-hidden="true">
        <span className="bg-block bg-block-1" />
        <span className="bg-block bg-block-2" />
        <span className="bg-block bg-block-3" />
        <span className="bg-block bg-block-4" />
        <span className="bg-block bg-block-5" />
      </div>

      <Navbar route={route} go={go} />
      <main className="page">
        {route.page === 'home' && <Home go={go} />}
        {route.page === 'projects' && <Projects go={go} />}
        {route.page === 'project' && <ProjectDetail id={route.id} go={go} />}
        {route.page === 'contacts' && <Contacts />}
        {route.page === 'notfound' && <NotFound go={go} />}
      </main>
      <footer className="footer">
        <span>© {new Date().getFullYear()} Angelina. Все права защищены.</span>
      </footer>
      <ScrollTop />
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);