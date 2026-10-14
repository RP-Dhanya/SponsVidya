import { useState } from 'react';
import { Save } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader } from '../../components/ui';
import { useData } from '../../context/DataContext';
import { useCurrentSponsor } from '../../hooks/useProfile';
import { sleep } from '../../lib/utils';
import { isPhone } from '../../lib/validation';

export default function SponsorProfile() {
  const sponsor = useCurrentSponsor();
  const { updateSponsor } = useData();
  const [v, setV] = useState({ name: sponsor.name, institution: sponsor.institution, phone: sponsor.phone });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (k) => (e) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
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
    await sleep(500);
    updateSponsor(sponsor.id, { name: v.name.trim(), institution: v.institution.trim(), phone: v.phone.trim() });
    setBusy(false);
    setSaved(true);
  }

  return (
    <div>
      <PageHeader title="Profile" subtitle="These details are pre-filled when you enroll to support a student." />
      <Card className="max-w-xl p-5">
        <form onSubmit={save} noValidate className="space-y-4">
          {saved && <Alert tone="success">Profile saved.</Alert>}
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
