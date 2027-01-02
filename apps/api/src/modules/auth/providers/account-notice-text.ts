import type { AccountNotice, Applicant } from '../account-notice.port';

/** Wording of the account notices (FEAT-020, SPEC-020-01 R6). Pure. */
export function accountNoticeMessage(notice: AccountNotice): { subject: string; text: string } {
  if (notice.kind === 'already_registered') {
    return {
      subject: 'Vous avez déjà un compte DJAFAT',
      text: [
        'Bonjour,',
        '',
        "Quelqu'un, sans doute vous, a voulu créer un compte DJAFAT avec cette adresse e-mail.",
        'Cette adresse a déjà un compte : il suffit de vous connecter.',
        '',
        'Dans DJAFAT, ouvrez « Compte », puis « Se connecter » :',
        '- avec votre mot de passe ;',
        '- ou avec « Recevoir un code par e-mail » ;',
        '- mot de passe oublié, ou jamais choisi : « Mot de passe oublié ? ».',
        '',
        "Si ce n'était pas vous, ignorez cet e-mail : rien n'a changé.",
        '',
        "L'équipe DJAFAT",
      ].join('\n'),
    };
  }
  if (notice.kind === 'welcome') return welcomeMessage(notice.applicant);
  if (notice.kind === 'application_received') return receivedMessage(notice.applicant, notice.at);
  if (notice.kind === 'application_approved') return approvedMessage(notice.applicant);
  if (notice.kind === 'application_rejected') {
    return rejectedMessage(notice.applicant, notice.reason);
  }
  if (notice.kind === 'change_decided') return changeDecidedMessage(notice);
  if (notice.kind === 'whatsapp_login') return whatsappLoginMessage(notice.at, notice.device);
  if (notice.kind === 'email_changed') {
    return {
      subject: 'L’adresse e-mail de votre compte DJAFAT a été changée',
      text: [
        'Bonjour,',
        '',
        `L'adresse e-mail de votre compte DJAFAT a été remplacée par ${notice.newAddress} le ${ndjamenaTime(notice.at)} (heure de N'Djamena).`,
        'Cette adresse-ci ne sert plus à vous connecter.',
        '',
        "Si c'est vous, il n'y a rien à faire.",
        "Si ce n'est pas vous, contactez DJAFAT tout de suite : quelqu'un utilise peut-être votre compte.",
        '',
        "L'équipe DJAFAT",
      ].join('\n'),
    };
  }
  return {
    subject: 'Votre mot de passe DJAFAT a été modifié',
    text: [
      'Bonjour,',
      '',
      `Le mot de passe de votre compte DJAFAT a été modifié le ${ndjamenaTime(notice.at)} (heure de N'Djamena).`,
      '',
      "Si c'est vous, il n'y a rien à faire.",
      "Si ce n'est pas vous, utilisez tout de suite « Mot de passe oublié ? » sur la page « Compte », puis contactez DJAFAT.",
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/** FEAT-022 SPEC-022-02 R8, SPEC-022-03 R6: what to complete after signing up, and where. */
function welcomeMessage(applicant: Applicant): { subject: string; text: string } {
  if (applicant.type === 'courier') {
    return {
      subject: 'Bienvenue sur DJAFAT : votre compte livreur est créé',
      text: [
        'Bonjour,',
        '',
        'Votre compte livreur DJAFAT est créé.',
        "Pour recevoir des courses, ouvrez l'application DJAFAT Livreur, connectez-vous avec cette adresse e-mail (mot de passe ou code reçu par e-mail), puis complétez :",
        '- une photo de votre visage ;',
        "- votre pièce d'identité (CNI ou passeport) ;",
        '- pour la moto et la voiture : votre permis et les papiers du véhicule (carte grise, assurance, plaque) ;',
        '- votre numéro Mobile Money (Airtel Money ou Moov Money) pour vos gains ;',
        "- un contact en cas d'urgence.",
        '',
        'Touchez ensuite « Envoyer pour validation » : DJAFAT vérifie votre dossier et vous répond par e-mail.',
        '',
        "L'équipe DJAFAT",
      ].join('\n'),
    };
  }
  return {
    subject: `Bienvenue sur DJAFAT : « ${applicant.restaurantName} » est inscrit`,
    text: [
      'Bonjour,',
      '',
      `Votre restaurant « ${applicant.restaurantName} » est inscrit sur DJAFAT. Il n'est pas encore visible des clients.`,
      'Ouvrez la console restaurant, connectez-vous avec cette adresse e-mail (mot de passe ou code reçu par e-mail), puis complétez les cinq étapes :',
      '1. Emplacement : le point sur la carte, l’adresse et un repère ;',
      '2. Horaires d’ouverture ;',
      '3. Menu, avec au moins un plat et son prix ;',
      '4. Logo et photo de couverture ;',
      "5. Papiers (numéro RCCM ou NIF, pièce d'identité du responsable) et numéro Mobile Money pour les paiements.",
      '',
      'Touchez ensuite « Envoyer pour validation » : DJAFAT vérifie le dossier et vous répond par e-mail.',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/** FEAT-052 SPEC-052-03: the application is with DJAFAT — what the pending page says, to keep. */
function receivedMessage(applicant: Applicant, at: Date): { subject: string; text: string } {
  const courier = applicant.type === 'courier';
  return {
    subject: courier
      ? 'Votre dossier de livreur DJAFAT est bien arrivé'
      : `Le dossier de « ${applicant.restaurantName} » est bien arrivé`,
    text: [
      'Bonjour,',
      '',
      courier
        ? `Merci ! DJAFAT a reçu votre dossier de livreur le ${ndjamenaTime(at)} (heure de N'Djamena).`
        : `Merci ! DJAFAT a reçu le dossier de « ${applicant.restaurantName} » le ${ndjamenaTime(at)} (heure de N'Djamena).`,
      '',
      'Où en est votre demande :',
      '1. Dossier envoyé : fait ;',
      '2. Vérification par DJAFAT : en cours ;',
      courier
        ? '3. Validation : à venir. Vous pourrez alors passer « En ligne » et recevoir des courses.'
        : '3. Validation : à venir. Votre restaurant sera alors visible des clients.',
      '',
      'Vous recevrez un e-mail dès que DJAFAT aura décidé. Vous n’avez rien à faire en attendant.',
      courier
        ? "Pour suivre votre demande, ouvrez l'application DJAFAT Livreur et connectez-vous."
        : 'Pour suivre votre demande, ouvrez la console restaurant et connectez-vous.',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/** FEAT-022 SPEC-022-07 R5: « Votre restaurant est validé ». */
function approvedMessage(applicant: Applicant): { subject: string; text: string } {
  if (applicant.type === 'courier') {
    return {
      subject: 'Votre compte livreur DJAFAT est validé',
      text: [
        'Bonjour,',
        '',
        'DJAFAT a vérifié votre dossier de livreur : il est validé.',
        "Ouvrez l'application DJAFAT Livreur et passez « En ligne » pour recevoir vos premières courses.",
        '',
        "L'équipe DJAFAT",
      ].join('\n'),
    };
  }
  return {
    subject: `Votre restaurant « ${applicant.restaurantName} » est validé`,
    text: [
      'Bonjour,',
      '',
      `DJAFAT a vérifié le dossier de « ${applicant.restaurantName} » : il est validé.`,
      'Votre restaurant est maintenant visible des clients de DJAFAT.',
      'Suivez vos commandes dans la console restaurant.',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/** FEAT-022 SPEC-022-07 R4, R5: « Votre demande de livreur est refusée : <motif> ». */
function rejectedMessage(applicant: Applicant, reason: string): { subject: string; text: string } {
  const courier = applicant.type === 'courier';
  return {
    subject: courier
      ? 'Votre demande de livreur DJAFAT est refusée'
      : `Le dossier de « ${applicant.restaurantName} » est refusé`,
    text: [
      'Bonjour,',
      '',
      courier
        ? 'DJAFAT a vérifié votre dossier de livreur et ne peut pas le valider pour le moment.'
        : `DJAFAT a vérifié le dossier de « ${applicant.restaurantName} » et ne peut pas le valider pour le moment.`,
      `Motif : ${reason}`,
      '',
      courier
        ? "Ouvrez l'application DJAFAT Livreur, corrigez ce qui est demandé, puis touchez « Envoyer pour validation »."
        : 'Ouvrez la console restaurant, corrigez ce qui est demandé, puis touchez « Envoyer pour validation ».',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/** What changed (SPEC-022-07 R6), as the e-mail names it. */
const CHANGE_LABELS: Readonly<Record<string, string>> = {
  mobile_money: 'le nouveau numéro Mobile Money',
  registry_number: 'le nouveau numéro RCCM ou NIF',
  registry: 'la nouvelle photo du RCCM ou du NIF',
  owner_id: "la nouvelle photo de la pièce d'identité du responsable",
  face: 'la nouvelle photo du visage',
  id_card: "la nouvelle photo de la pièce d'identité",
  driving_licence: 'la nouvelle photo du permis',
  vehicle_registration: 'la nouvelle photo de la carte grise',
  insurance: "la nouvelle photo de l'assurance",
  plate: 'la nouvelle photo de la plaque',
};

/** FEAT-022 SPEC-022-07 R5, R6: a change after the approval, accepted or refused. */
function changeDecidedMessage(notice: Extract<AccountNotice, { kind: 'change_decided' }>): {
  subject: string;
  text: string;
} {
  const what = CHANGE_LABELS[notice.topic] ?? 'votre changement';
  const of =
    notice.applicant.type === 'restaurant' ? ` de « ${notice.applicant.restaurantName} »` : '';
  const money = notice.topic === 'mobile_money';
  const courier = notice.applicant.type === 'courier';
  if (notice.status === 'approved') {
    return {
      subject: money
        ? 'Votre nouveau numéro Mobile Money est accepté'
        : 'Votre nouveau papier est accepté',
      text: [
        'Bonjour,',
        '',
        `DJAFAT a accepté ${what}${of}.`,
        money
          ? courier
            ? 'Vos prochains gains y seront envoyés.'
            : 'Les prochains paiements y seront envoyés.'
          : notice.topic === 'registry_number'
            ? "Il remplace l'ancien dans votre dossier."
            : "Elle remplace l'ancienne dans votre dossier.",
        '',
        "L'équipe DJAFAT",
      ].join('\n'),
    };
  }
  return {
    subject: money
      ? "Votre nouveau numéro Mobile Money n'est pas accepté"
      : "Votre nouveau papier n'est pas accepté",
    text: [
      'Bonjour,',
      '',
      `DJAFAT n'a pas accepté ${what}${of}.`,
      `Motif : ${notice.reason ?? '—'}`,
      money
        ? 'Les paiements continuent vers le numéro déjà validé.'
        : 'Le papier déjà validé reste dans votre dossier.',
      courier
        ? "Vous pouvez en envoyer un autre depuis l'application DJAFAT Livreur."
        : 'Vous pouvez en envoyer un autre depuis la console restaurant.',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

/**
 * FEAT-023 (SPEC-023-04 R3, R4): « Nouvelle connexion par WhatsApp » — when and
 * on which device, and what to do if it was not you. No code, no link that
 * logs in, no IP address.
 */
function whatsappLoginMessage(at: Date, device: string): { subject: string; text: string } {
  return {
    subject: 'Nouvelle connexion par WhatsApp',
    text: [
      'Bonjour,',
      '',
      `Votre compte DJAFAT vient d'être ouvert par WhatsApp le ${ndjamenaTime(at)} (heure de N'Djamena), sur : ${device}.`,
      '',
      "Si c'est vous, il n'y a rien à faire.",
      '',
      "Si ce n'est pas vous, quelqu'un vous a sans doute demandé d'envoyer un code sur WhatsApp : n'envoyez jamais un code DJAFAT pour une autre personne.",
      'Utilisez tout de suite « Mot de passe oublié ? » sur la page « Compte » : le nouveau mot de passe déconnecte tous les appareils. Puis contactez DJAFAT.',
      '',
      "L'équipe DJAFAT",
    ].join('\n'),
  };
}

const NDJAMENA = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Ndjamena',
  dateStyle: 'long',
  timeStyle: 'short',
});

function ndjamenaTime(at: Date): string {
  return NDJAMENA.format(at);
}
