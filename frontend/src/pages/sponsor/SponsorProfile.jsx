import { useState } from 'react';
import { Save } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useCurrentSponsor } from '../../hooks/useProfile';
import { api } from '../../lib/api';
import { isPhone } from '../../lib/validation';

export default function SponsorProfile() {
  const sponsor = useCurrentSponsor();
  const { sponsorToken } = useAuth();
  const { upsertSponsor } = useData();
  const [v, setV] = useState({ name: sponsor.name, institution: sponsor.institution, phone: sponsor.phone });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    setServerError('');
    setSaved(false);
  };

  async function save(e) {
    e.preventDefault();
    const er = {};
    if (v.name.trim().length < 3) er.name = 'Enter your full name.';
    if (v.institution.trim().length < 2) er.institution = 'Institution name is required.';
    if (!isPhone(v.phone)) er.phone = 'Enter a valid 10-digit mobile number.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setServerError('');
    try {
      const res = await api.updateSponsorMe(sponsorToken, {
        name: v.name.trim(),
        institution: v.institution.trim(),
        phone: v.phone.trim(),
      });
      upsertSponsor(res.sponsor);
      setSaved(true);
    } catch (err) {
      setErrors(err.fields ?? {});
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Profile" subtitle="These details are pre-filled when you enroll to support a student." />
      <Card className="max-w-xl p-5">
        <form onSubmit={save} noValidate className="space-y-4">
          {saved && <Alert tone="success">Profile saved.</Alert>}
          {serverError && <Alert tone="error">{serverError}</Alert>}
          <Field label="Full name" htmlFor="sp-name" error={errors.name}>
            <Input id="sp-name" value={v.name} onChange={set('name')} error={errors.name} />
          </Field>
          <Field label="Institution / organisation name" htmlFor="sp-inst" error={errors.institution}>
            <Input id="sp-inst" value={v.institution} onChange={set('institution')} error={errors.institution} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" htmlFor="sp-phone" error={errors.phone}>
              <Input id="sp-phone" value={v.phone} onChange={set('phone')} error={errors.phone} maxLength={10} inputMode="numeric" />
            </Field>
            <Field label="Email ID">
              <Input value={sponsor.email} disabled />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={busy}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
