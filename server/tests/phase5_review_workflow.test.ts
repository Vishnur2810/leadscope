import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { prisma } from '../src/lib/prisma';

/**
 * Review workflow hardening:
 * - flagging a lead requires a reason, and the reason is kept in its history
 * - "send to review" is logged as a review request, not as a flag
 * - researchers can submit their own leads for review
 * - an admin cannot demote or deactivate their own account
 */
describe('Phase 5: review workflow and admin self-protection', () => {
  let researcherToken = '';
  let reviewerToken = '';
  let adminToken = '';
  let adminId = '';
  let leadId = '';

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'leadscope-test-secret';
    const login = (email: string) => request(app).post('/api/auth/login').send({ email, password: 'LeadScope2026!' });
    const [r, v, a] = await Promise.all([
      login('researcher@basixeratech.demo'),
      login('reviewer@basixeratech.demo'),
      login('admin@basixeratech.demo'),
    ]);
    researcherToken = r.body.token;
    reviewerToken = v.body.token;
    adminToken = a.body.token;
    adminId = a.body.user.id;

    const created = await request(app)
      .post('/api/leads')
      .set(auth(researcherToken))
      .send({
        businessName: `Workflow Test Studio ${Date.now()}`,
        websiteUrl: `https://workflow-${Date.now()}.example.org`,
        industry: 'Design',
        location: 'Chennai, India',
        sourceName: 'Test directory',
        sourceUrl: 'https://directory.example.org/listing',
        researchDate: '2026-12-01',
      });
    expect(created.status).toBe(201);
    leadId = created.body.lead.id;
  });

  afterAll(async () => {
    if (leadId) await prisma.lead.deleteMany({ where: { id: leadId } });
    await prisma.$disconnect();
  });

  it('lets a researcher submit their own lead for review, once', async () => {
    const res = await request(app).post(`/api/leads/${leadId}/submit-review`).set(auth(researcherToken));
    expect(res.status).toBe(200);
    expect(res.body.lead.verificationStatus).toBe('PENDING_REVIEW');

    const again = await request(app).post(`/api/leads/${leadId}/submit-review`).set(auth(researcherToken));
    expect(again.status).toBe(409);
  });

  it('refuses a flag without a reason and keeps the reason when given', async () => {
    const noReason = await request(app)
      .patch(`/api/leads/${leadId}/verify`)
      .set(auth(reviewerToken))
      .send({ verificationStatus: 'NEEDS_CORRECTION' });
    expect(noReason.status).toBe(400);

    const withReason = await request(app)
      .patch(`/api/leads/${leadId}/verify`)
      .set(auth(reviewerToken))
      .send({ verificationStatus: 'NEEDS_CORRECTION', comment: 'Source link returns a 404 page' });
    expect(withReason.status).toBe(200);

    const detail = await request(app).get(`/api/leads/${leadId}`).set(auth(researcherToken));
    const flag = detail.body.lead.activityLogs.find((l: { action: string }) => l.action === 'FLAGGED_CORRECTION');
    expect(flag?.details?.comment).toBe('Source link returns a 404 page');
  });

  it('lets the researcher resubmit after a flag, and logs send-to-review correctly', async () => {
    const resubmit = await request(app).post(`/api/leads/${leadId}/submit-review`).set(auth(researcherToken));
    expect(resubmit.status).toBe(200);

    await request(app)
      .patch(`/api/leads/${leadId}/verify`)
      .set(auth(reviewerToken))
      .send({ verificationStatus: 'NEEDS_CORRECTION', comment: 'Phone number does not match' });
    const send = await request(app)
      .patch(`/api/leads/${leadId}/verify`)
      .set(auth(reviewerToken))
      .send({ verificationStatus: 'PENDING_REVIEW' });
    expect(send.status).toBe(200);

    const detail = await request(app).get(`/api/leads/${leadId}`).set(auth(reviewerToken));
    const latest = detail.body.lead.activityLogs[0];
    expect(latest.action).toBe('UPDATED');
    expect(latest.details.summary).toBe('Sent for review');
  });

  it('stops an admin from demoting or deactivating themselves', async () => {
    const demote = await request(app).patch(`/api/users/${adminId}`).set(auth(adminToken)).send({ role: 'REVIEWER' });
    expect(demote.status).toBe(400);
    expect(demote.body.code).toBe('SELF_DEMOTE');

    const deactivate = await request(app).patch(`/api/users/${adminId}`).set(auth(adminToken)).send({ isActive: false });
    expect(deactivate.status).toBe(400);
    expect(deactivate.body.code).toBe('SELF_DEACTIVATE');

    const me = await request(app).get('/api/auth/me').set(auth(adminToken));
    expect(me.body.user.role).toBe('ADMIN');
  });
});
