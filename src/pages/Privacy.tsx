import { Icon } from '../components/ui/Icon';
import { Callout } from '../components/ui/Callout';
import { adsEnabled } from '../lib/ads';

const ext = 'font-semibold text-accent underline underline-offset-2';

export default function Privacy() {
  const ads = adsEnabled();
  return (
    <div className="fade-up space-y-6">
      <header className="card p-6 sm:p-8">
        <p className="eyebrow !m-0">Информация</p>
        <h1 className="!mb-2 !mt-1 text-[1.9rem] font-extrabold text-ink">Поверителност и реклами</h1>
        <p className="!m-0 max-w-3xl text-[1rem] leading-relaxed text-muted">
          Тук е описано какви данни използва сайтът „Клинична лаборатория – Интерактивно обучение“ и как се показват рекламите.
        </p>
      </header>

      <section className="card p-6" aria-labelledby="p1">
        <h2 id="p1" className="!m-0 flex items-center gap-2 text-[1.15rem] font-bold text-ink">
          <Icon name="lock" size={18} className="text-accent" /> Какво запазва сайтът
        </h2>
        <ul className="!mb-0 !mt-3 list-disc space-y-1.5 pl-5 text-[0.95rem] leading-relaxed text-muted">
          <li>Единствената информация, която сайтът записва в твоя браузър, е изборът на светла или тъмна тема.</li>
          <li>Няма регистрация, профили, коментари или формуляри. Резултатите от изпита не се запазват и не се изпращат никъде.</li>
          <li>
            Сайтът се обслужва от хостинг доставчик (Netlify). Както при всеки уебсайт, доставчикът може да обработва технически данни при
            зареждане на страница, например IP адрес и тип на браузъра.
          </li>
        </ul>
      </section>

      {ads ? (
        <section className="card p-6" aria-labelledby="p2">
          <h2 id="p2" className="!m-0 flex items-center gap-2 text-[1.15rem] font-bold text-ink">
            <Icon name="eye" size={18} className="text-accent" /> Реклами
          </h2>
          <div className="space-y-3 text-[0.95rem] leading-relaxed text-muted">
            <p className="!mb-0 !mt-3">
              Сайтът показва реклами на Google AdSense. Рекламите са означени с „Реклама“, не са част от учебния материал и не представляват
              медицинска препоръка. Не се показват по време на самия изпит.
            </p>
            <p className="!m-0">
              Google и неговите партньори могат да използват бисквитки и подобни технологии, за да показват и измерват реклами. В Европейското
              икономическо пространство, Обединеното кралство и Швейцария се показва съобщение за съгласие, чрез което избираш какви данни да
              се използват; избора можеш да промениш по всяко време.
            </p>
            <p className="!m-0">
              Повече информация:{' '}
              <a className={ext} href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
                как Google използва данни от сайтове, които ползват неговите услуги
              </a>
              {' · '}
              <a className={ext} href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
                настройки на рекламите в Google
              </a>
              .
            </p>
          </div>
        </section>
      ) : (
        <section className="card p-6" aria-labelledby="p2">
          <h2 id="p2" className="!m-0 flex items-center gap-2 text-[1.15rem] font-bold text-ink">
            <Icon name="eye" size={18} className="text-accent" /> Реклами
          </h2>
          <p className="!mb-0 !mt-3 text-[0.95rem] leading-relaxed text-muted">В момента сайтът не показва реклами и не зарежда външни скриптове.</p>
        </section>
      )}

      <div className="edu">
        <Callout
          tone="info"
          title="Образователен материал"
          text="Съдържанието е предназначено за обучение и не е диагностичен инструмент. Всички числови примери са илюстративни."
        />
      </div>
    </div>
  );
}
