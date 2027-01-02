'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type AdminSettings, type CompanyDocumentKind } from '@djafat/sdk';
import { Badge, Heading, Icon, Skeleton, Stack, Text, type IconName } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { useStepUp } from '@/components/StepUp';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { StepUpCancelled } from '@/lib/step-up-flow';
import {
  LOAD_ERROR,
  WAITING_TEXT,
  amountText,
  changeText,
  documentProblem,
  durationText,
  loadOutcome,
  mobileMoneyView,
  phoneText,
  textOrNotSet,
} from '@/lib/settings';
import {
  CompanyEditor,
  ContactsEditor,
  ContactsNote,
  Definitions,
  MobileMoneyEditor,
  OrderRulesEditor,
} from './SettingsForms';
import styles from './settings.module.css';
import { adminRefusal } from '@/lib/refusals';

type LoadState = 'loading' | 'ready' | 'waiting' | 'error';
type Editing =
  | { readonly section: 'mobileMoney'; readonly code: string }
  | { readonly section: 'company' | 'orderRules' | 'contacts' };

/** The operators the platform knows, named while the server cannot be read yet (SPEC-030-01 R8). */
const KNOWN_OPERATORS = ['Airtel Money', 'Tigo Cash', 'Moov Money'];
const DAY = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Ndjamena',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const SECTIONS: ReadonlyArray<{ id: string; title: string; icon: IconName }> = [
  { id: 'mobile-money', title: 'Mobile money', icon: 'smartphone' },
  { id: 'societe', title: 'Société', icon: 'building' },
  { id: 'commandes', title: 'Commandes et paiement', icon: 'banknote' },
  { id: 'contacts', title: 'Contacts montrés aux clients', icon: 'phone-call' },
];

/**
 * FEAT-030 (SPEC-030-01, SPEC-030-02): « Paramètres » — mobile money
 * operators, DJAFAT's company papers, the rules of orders and payment, the
 * contacts shown to customers. Each section opens its form with « Modifier »;
 * saving asks for the step-up code (428 → `useStepUp`). While the server has
 * no `/admin/settings` route (404), the page says so and waits.
 */
export default function SettingsPage() {
  const router = useRouter();
  const withStepUp = useStepUp();
  const [state, setState] = useState<LoadState>('loading');
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saved, setSaved] = useState(false);
  const [documentMessage, setDocumentMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileKind, setFileKind] = useState<CompanyDocumentKind>('rccm');

  const load = useCallback(async () => {
    setState('loading');
    try {
      setSettings(await api.admin.settings.get());
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setState(loadOutcome(err));
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  function done(next: AdminSettings) {
    setSettings(next);
    setEditing(null);
    setSaved(true);
  }

  function edit(next: Editing) {
    setSaved(false);
    setDocumentMessage(null);
    setEditing(next);
  }

  async function upload(kind: CompanyDocumentKind, file: File) {
    const problem = documentProblem(file);
    setDocumentMessage(problem);
    if (problem) return;
    try {
      done(await withStepUp(() => api.admin.settings.uploadCompanyDocument(kind, file)));
    } catch (err) {
      if (err instanceof StepUpCancelled) return;
      setDocumentMessage(adminRefusal(err, 'Envoi impossible : réessayez.'));
    }
  }

  async function view(kind: CompanyDocumentKind) {
    try {
      const link = await api.admin.settings.companyDocumentLink(kind);
      window.open(link.url, '_blank', 'noopener');
    } catch {
      setDocumentMessage('Le certificat n’a pas pu être ouvert.');
    }
  }

  const ready = state === 'ready' && settings !== null;
  const modify = (target: Editing, label: string) =>
    ready ? (
      <Button variant="secondary" size="sm" onClick={() => edit(target)} aria-label={label}>
        <Icon name="pencil" size={16} /> Modifier
      </Button>
    ) : null;
  const sectionHead = (index: number, change: string | null, action?: ReactNode) => {
    const section = SECTIONS[index]!;
    return (
      <div className={styles['sectionHead']}>
        <h2 id={`${section.id}-title`} className={styles['sectionTitle']}>
          <Icon name={section.icon} size={20} />
          {section.title}
        </h2>
        <div className={styles['sectionMeta']}>
          {change && <span className={styles['change']}>{change}</span>}
          {action}
        </div>
      </div>
    );
  };
  const dash = '—';

  return (
    <Stack gap="lg">
      <header className={styles['header']}>
        <Heading level={1}>Paramètres</Heading>
        <Text tone="secondary">
          Les réglages de DJAFAT. Chaque modification demande votre code de double authentification
          et reste dans l’historique.
        </Text>
      </header>

      <nav aria-label="Parties des paramètres" className={styles['chips']}>
        {SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`} className={styles['chip']}>
            {section.id === 'contacts' ? 'Contacts' : section.title}
          </a>
        ))}
      </nav>

      {state === 'waiting' && <Alert tone="info">{WAITING_TEXT}</Alert>}
      {state === 'error' && (
        <Alert tone="danger">
          {LOAD_ERROR}{' '}
          <button type="button" className={styles['retry']} onClick={() => void load()}>
            Réessayer
          </button>
        </Alert>
      )}
      {saved && (
        <p role="status" className={styles['saved']}>
          <Icon name="circle-check" size={16} /> Paramètres enregistrés.
        </p>
      )}
      {state === 'loading' && <Skeleton height={240} />}

      {state !== 'loading' && (
        <>
          <section
            id="mobile-money"
            aria-labelledby="mobile-money-title"
            className={styles['section']}
          >
            {sectionHead(0, ready ? changeText(settings.lastChanges.mobileMoney) : null)}
            <div className={styles['operators']}>
              {ready && settings.mobileMoney.length === 0 && (
                <Text tone="secondary">
                  Aucun opérateur de mobile money n’est connu du serveur.
                </Text>
              )}
              {ready
                ? settings.mobileMoney.map((setting) => {
                    const card = mobileMoneyView(setting);
                    const open =
                      editing?.section === 'mobileMoney' && editing.code === setting.providerCode;
                    return (
                      <article
                        key={card.code}
                        className={styles['operator']}
                        aria-label={card.name}
                      >
                        <div className={styles['operatorHead']}>
                          <h3 className={styles['operatorName']}>{card.name}</h3>
                          <Badge tone={card.status === 'Actif' ? 'success' : 'neutral'}>
                            {card.status}
                          </Badge>
                        </div>
                        {open ? (
                          <MobileMoneyEditor
                            setting={setting}
                            onSaved={done}
                            onCancel={() => setEditing(null)}
                          />
                        ) : (
                          <>
                            <Definitions
                              rows={[
                                ['Numéro marchand', card.number],
                                ['Frais', card.fee],
                                ['Plafond par paiement', card.cap],
                                ['Clé API', card.apiKey],
                              ]}
                            />
                            {modify(
                              { section: 'mobileMoney', code: card.code },
                              `Modifier ${card.name}`,
                            )}
                          </>
                        )}
                      </article>
                    );
                  })
                : KNOWN_OPERATORS.map((name) => (
                    <article key={name} className={styles['operator']} aria-label={name}>
                      <div className={styles['operatorHead']}>
                        <h3 className={styles['operatorName']}>{name}</h3>
                        <Badge tone="warning">Pas encore lisible</Badge>
                      </div>
                      <Definitions
                        rows={[
                          ['Numéro marchand', dash],
                          ['Frais', dash],
                          ['Plafond par paiement', dash],
                        ]}
                      />
                    </article>
                  ))}
            </div>
            <p className={styles['note']}>
              <Icon name="key-round" size={16} />
              Les clés API des opérateurs restent sur le serveur : cette page dit seulement si elles
              sont configurées, sans jamais les montrer.
            </p>
          </section>

          <section id="societe" aria-labelledby="societe-title" className={styles['section']}>
            {sectionHead(
              1,
              ready ? changeText(settings.lastChanges.company) : null,
              editing?.section === 'company'
                ? null
                : modify({ section: 'company' }, 'Modifier la société'),
            )}
            {ready && editing?.section === 'company' ? (
              <CompanyEditor
                settings={settings.company}
                onSaved={done}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <Definitions
                rows={
                  ready
                    ? [
                        ['Raison sociale', textOrNotSet(settings.company.legalName)],
                        ['Adresse', textOrNotSet(settings.company.address)],
                        ['Téléphone', phoneText(settings.company.phone)],
                        ['E-mail', textOrNotSet(settings.company.email)],
                        ['Numéro RCCM', textOrNotSet(settings.company.rccmNumber)],
                        ['Numéro NIF', textOrNotSet(settings.company.nifNumber)],
                      ]
                    : [
                        ['Raison sociale', dash],
                        ['Numéro RCCM', dash],
                        ['Numéro NIF', dash],
                      ]
                }
              />
            )}
            {ready && (
              <div className={styles['documents']}>
                {(['rccm', 'nif'] as const).map((kind) => {
                  const doc =
                    kind === 'rccm' ? settings.company.rccmDocument : settings.company.nifDocument;
                  const label = kind === 'rccm' ? 'Certificat RCCM' : 'Certificat NIF';
                  return (
                    <div key={kind} className={styles['document']}>
                      <Icon name="upload" size={20} />
                      <div className={styles['documentText']}>
                        <strong>{label}</strong>
                        <span className={styles['muted']}>
                          {doc
                            ? `Ajouté le ${DAY.format(new Date(doc.uploadedAt))}`
                            : 'PDF, JPEG ou PNG, 5 Mo au plus'}
                        </span>
                      </div>
                      {doc && (
                        <Button variant="ghost" size="sm" onClick={() => void view(kind)}>
                          Voir
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`${doc ? 'Remplacer' : 'Ajouter'} : ${label}`}
                        onClick={() => {
                          setFileKind(kind);
                          setDocumentMessage(null);
                          fileInput.current?.click();
                        }}
                      >
                        {doc ? 'Remplacer' : 'Ajouter'}
                      </Button>
                    </div>
                  );
                })}
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void upload(fileKind, file);
                  }}
                />
                {documentMessage && <Alert tone="danger">{documentMessage}</Alert>}
              </div>
            )}
          </section>

          <section id="commandes" aria-labelledby="commandes-title" className={styles['section']}>
            {sectionHead(
              2,
              ready ? changeText(settings.lastChanges.orderRules) : null,
              editing?.section === 'orderRules'
                ? null
                : modify({ section: 'orderRules' }, 'Modifier les commandes et le paiement'),
            )}
            {ready && editing?.section === 'orderRules' ? (
              <OrderRulesEditor
                settings={settings.orderRules}
                onSaved={done}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <Definitions
                rows={[
                  [
                    'Espèces, palier 1 (nouveau client)',
                    ready ? `${amountText(settings.orderRules.codCapsMinor.t1)} au plus` : dash,
                  ],
                  [
                    'Espèces, palier 2',
                    ready ? `${amountText(settings.orderRules.codCapsMinor.t2)} au plus` : dash,
                  ],
                  [
                    'Espèces, palier 3',
                    ready ? `${amountText(settings.orderRules.codCapsMinor.t3)} au plus` : dash,
                  ],
                  [
                    'Délai pour payer une commande',
                    ready ? durationText(settings.orderRules.unpaidOrderTtlSeconds) : dash,
                  ],
                ]}
              />
            )}
          </section>

          <section id="contacts" aria-labelledby="contacts-title" className={styles['section']}>
            {sectionHead(
              3,
              ready ? changeText(settings.lastChanges.contacts) : null,
              editing?.section === 'contacts'
                ? null
                : modify({ section: 'contacts' }, 'Modifier les contacts'),
            )}
            {ready && editing?.section === 'contacts' ? (
              <ContactsEditor
                settings={settings.contacts}
                onSaved={done}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <>
                <Definitions
                  rows={[
                    [
                      'WhatsApp (commandes et aide)',
                      ready ? phoneText(settings.contacts.whatsappOrderNumber) : dash,
                    ],
                    ['Téléphone (appels)', ready ? phoneText(settings.contacts.callNumber) : dash],
                    [
                      'E-mail du support',
                      ready ? textOrNotSet(settings.contacts.supportEmail) : dash,
                    ],
                  ]}
                />
                {ready && <ContactsNote />}
              </>
            )}
          </section>
        </>
      )}
    </Stack>
  );
}
