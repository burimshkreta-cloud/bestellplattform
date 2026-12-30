'use client';
import { useEffect, useState } from 'react';
import { Smartphone, X } from 'lucide-react';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

/** Offers "install as app" (Android/Chrome prompt, iOS instructions). Hidden when already installed or dismissed. */
export default function InstallApp() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try { dismissed = localStorage.getItem('install-dismissed') === '1'; } catch { /* ignore */ }
    if (standalone || dismissed) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIos(isIos);
    if (isIos) setShow(true);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); setShow(true); };
    const onInstalled = () => setShow(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  if (!show) return null;
  const dismiss = () => { setShow(false); try { localStorage.setItem('install-dismissed', '1'); } catch { /* ignore */ } };
  const install = async () => {
    if (evt) { await evt.prompt(); const c = await evt.userChoice; if (c.outcome === 'accepted') setShow(false); setEvt(null); }
    else setHelp(h => !h);
  };

  return (
    <div className="card flex flex-col gap-2 border-l-8 border-l-brand p-3">
      <div className="flex items-center gap-3">
        <Smartphone size={20} className="shrink-0" />
        <p className="flex-1 text-sm"><b>Als App installieren:</b> Symbol auf dem Startbildschirm, Vollbild, schneller Zugriff auf Ihre Touren.</p>
        <button className="btn btn-brand btn-sm" onClick={install}>Installieren</button>
        <button className="btn btn-ghost btn-sm" aria-label="Ausblenden" onClick={dismiss}><X size={14} /></button>
      </div>
      {help && (
        <ol className="ml-8 list-decimal text-sm text-muted">
          {ios ? <>
            <li>In <b>Safari</b> unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen.</li>
            <li><b>Zum Home-Bildschirm</b> wählen und <b>Hinzufügen</b> tippen.</li>
          </> : <>
            <li>Im Browser-Menü (⋮) <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b> wählen.</li>
            <li>Mit <b>Installieren</b> bestätigen.</li>
          </>}
        </ol>
      )}
    </div>
  );
}
