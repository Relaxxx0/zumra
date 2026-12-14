'use client';

import { useEffect, useRef } from 'react';
import { initSite } from '@/lib/site';

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return initSite();
  }, []);

  return (
    <div ref={rootRef}>
      <audio id="song" src="/muzik.mp3" loop preload="auto" />

      <canvas id="scene" />
      <div className="vignette" />
      <button id="sound" title="Sesi aç / kapat" aria-label="Sesi aç veya kapat">
        🔊
      </button>

      <div className="gate" id="gate">
        <div className="gate-inner">
          <div className="gate-heart">💌</div>
          <div className="tag">Zumra&apos;ya özel</div>
          <div className="gate-name">Zumra,</div>
          <div className="gate-sub">sana bir şey söylemem lazım…</div>
          <div className="gate-from">— Alperen&apos;den 💌</div>
          <button className="btn primary gate-btn" id="gateBtn">
            Aç ve dinle 🎧
          </button>
          <div className="gate-note">müzik eşliğinde — sesini açık tut 💗</div>
        </div>
      </div>

      <div className="tl" id="tlOverlay" aria-hidden="true">
        <canvas id="tlCanvas" />
        <div className="tl-inner" role="dialog" aria-modal="true" aria-label="Anılar ve zaman çizelgesi">
          <button className="tl-x" id="tlX" aria-label="Kapat">
            ✕
          </button>
          <div className="tag">anılar &amp; zaman çizelgesi</div>
          <h2>Zumra ile Bizim Hikâyemiz</h2>
          <div className="tl-stage">
            <div className="tl-date">
              <div className="tl-day" id="tlDay">
                28
              </div>
              <div className="tl-month" id="tlMonth">
                Ekim
              </div>
            </div>
            <div className="tl-status" id="tlStatus">
              her şey 28 Ekim&apos;de başladı 💬
            </div>
            <div className="tl-count" id="tlCount">
              konuşmaya başlayalı <b>1 gün</b>
            </div>
          </div>
          <div className="tl-line">
            <div className="tl-track">
              <div className="tl-fill" id="tlFill" />
            </div>
            <div className="tl-marker" id="tlMarker">
              💗
            </div>
            <div className="tl-node" style={{ left: '0%' }}>
              <span className="dot" />
              <b>28 Ekim</b>
            </div>
            <div className="tl-node" id="tlNode2" style={{ left: '47%' }}>
              <span className="dot" />
              <b>19 Kasım</b>
            </div>
            <div className="tl-node" style={{ left: '100%' }}>
              <span className="dot" />
              <b>Bugün</b>
            </div>
          </div>
          <div className="tl-cards">
            <div className="tl-card" id="tlCard1">
              <div className="when">28 Ekim</div>
              <div className="what">İlk merhaba 💬</div>
              <div className="desc">Konuşmaya başladık. O gün her şey sessizce başladı.</div>
            </div>
            <div className="tl-card" id="tlCard2">
              <div className="when">19 Kasım</div>
              <div className="what">Sevgili olduk 💗</div>
              <div className="desc" id="tlDesc2">
                22 gün sonra resmiyet kazandı: artık sen benim sevgilimsin.
              </div>
            </div>
            <div className="tl-card" id="tlCard3">
              <div className="when" id="tlWhen3">
                Bugün
              </div>
              <div className="what">Hâlâ seninleyim ✨</div>
              <div className="desc" id="tlDesc3">
                25 gündür sevgiliyiz ve sana her gün biraz daha aşığım.
              </div>
            </div>
          </div>
          <div className="tl-actions">
            <button className="btn ghost small" id="tlReplay">
              Tekrar oynat 🔁
            </button>
            <button className="btn primary small" id="tlClose">
              Kalbine dön 💗
            </button>
          </div>
        </div>
      </div>

      <div className="stage" id="stage">
        <div className="heart-zone" id="heartZone">
          <video className="mini-video" id="miniVideo" src="/klip.mp4" muted loop playsInline preload="auto" />
        </div>
        <main className="card" id="card">
          <div className="tag" id="tag">
            küçük bir özür
          </div>
          <h1 id="title">
            Sensiz 3 gün,
            <br />
            <span>bana 3 yıl gibi geldi.</span>
          </h1>
          <p className="lead" id="p1" />
          <p id="p2" />
          <p id="p3" />
          <p id="plea" className="plea" hidden />
          <div className="actions" id="actions">
            <button className="btn primary" id="forgive">
              Affet beni 💗
            </button>
            <span className="shrink-wrap" id="stubbornWrap">
              <button className="btn ghost" id="stubborn">
                Hâlâ kızgınım 😤
              </button>
            </span>
          </div>
          <button className="memory-link" id="openTl">
            🕰️ Anılarımız &amp; Zaman Çizelgesi
          </button>
          <div className="sign" id="sign">
            — özür dilerim. hem de çok 💌
          </div>
        </main>
      </div>

      <div className="hint" id="hint">
        boşluğa tıkla — kalpler uçuşsun ✨
      </div>
    </div>
  );
}
