import { beforeEach, describe, expect, it, vi } from 'vitest';
import { partnerDecisionNotice } from '@/lib/partners';

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('@/lib/email-templates/send-email', () => ({ sendTemplateEmail: send }));
import { notifyPartnerDecision } from '@/lib/partner-notifications.server';

const application = {
  id: '67c5eafb-468f-4529-b31b-6e147ba6f383',
  email: 'partenaire@example.org',
  contact_name: 'Partenaire',
  organisation: 'Organisation',
  decided_at: '2026-12-07T08:02:00.000Z',
};

beforeEach(() => { send.mockReset(); send.mockResolvedValue({ sent: true }); });

describe('notifications de décision partenaire', () => {
  it('une acceptation déclenche la notification', () => {
    expect(partnerDecisionNotice('à étudier', 'acceptée')).toBe('accepted');
    expect(partnerDecisionNotice('refusée', 'acceptée')).toBe('accepted');
  });
  it('le retrait d’un accès accepté déclenche la notification', () => {
    expect(partnerDecisionNotice('acceptée', 'refusée')).toBe('revoked');
  });
  it('ni un refus initial ni une décision inchangée ne déclenchent de notification', () => {
    expect(partnerDecisionNotice('à étudier', 'refusée')).toBeNull();
    expect(partnerDecisionNotice('acceptée', 'acceptée')).toBeNull();
    expect(partnerDecisionNotice('refusée', 'refusée')).toBeNull();
  });
  it('envoie à l’adresse enregistrée, avec une clé stable pour la même décision', async () => {
    expect(await notifyPartnerDecision(application, 'accepted')).toBe('sent');
    expect(send).toHaveBeenCalledWith('partner-decision', 'partenaire@example.org', expect.objectContaining({
      idempotencyKey: 'partner-decision-67c5eafb-468f-4529-b31b-6e147ba6f383-2026-12-07T08:02:00.000Z-accepted',
    }));
  });
  it('le lien de l’e-mail mène au site publié, quelle que soit l’adresse d’où le cabinet décide', async () => {
    await notifyPartnerDecision(application, 'accepted');
    expect(send.mock.calls[0]?.[2].templateData.link).toBe('https://new-home-for-apps.lovable.app/auth?retour=%2Fespace-partenaire');
  });
  it('une nouvelle acceptation a une nouvelle clé de décision', async () => {
    await notifyPartnerDecision(application, 'accepted');
    await notifyPartnerDecision({ ...application, decided_at: '2026-12-08T08:02:00.000Z' }, 'accepted');
    expect(send.mock.calls[0]?.[2].idempotencyKey).not.toBe(send.mock.calls[1]?.[2].idempotencyKey);
  });
  it('ne tente pas d’envoyer à une adresse invalide', async () => {
    expect(await notifyPartnerDecision({ ...application, email: '' }, 'revoked')).toBe('failed');
    expect(send).not.toHaveBeenCalled();
  });
  it('respecte la suppression du destinataire sans réessayer', async () => {
    send.mockResolvedValue({ sent: false, reason: 'recipient_suppressed' });
    expect(await notifyPartnerDecision(application, 'revoked')).toBe('suppressed');
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('une erreur d’envoi ne fait pas échouer la décision déjà enregistrée', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockRejectedValue(new Error('delivery error'));
    expect(await notifyPartnerDecision(application, 'revoked')).toBe('failed');
    expect(send).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});