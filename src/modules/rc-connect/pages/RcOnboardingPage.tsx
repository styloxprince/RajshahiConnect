import { useNavigate } from 'react-router-dom';
import { RC_DEFAULT_PRIVACY } from '../constants';
import { RcProfileForm } from '../components/RcProfileForm';
import { saveRcProfile } from '../services/rcProfileService';
import type { RcGender, RcProfileFormInput, RcPublicProfile } from '../types';

interface RcOnboardingPageProps {
  onProfileSaved: (profile: RcPublicProfile) => void;
}

export function RcOnboardingPage({ onProfileSaved }: RcOnboardingPageProps) {
  const navigate = useNavigate();

  // Profile identity is intentionally completely independent of auth email.
  const initialValues: RcProfileFormInput = {
    displayName: '',
    username: '',
    dateOfBirth: '',
    gender: '' as RcGender,
    cityArea: '',
    photoUrl: '',
    coverUrl: '',
    gallery: [],
    phone: '',
    privacy: { ...RC_DEFAULT_PRIVACY },
  };

  return (
    <div className="mx-auto max-w-2xl">
      <RcProfileForm
        mode="onboarding"
        initialValues={initialValues}
        submitLabel="প্রোফাইল সম্পন্ন করুন"
        onSubmit={async (values, gpsCoords) => {
          const { publicProfile } = await saveRcProfile(values, {
            isNew: true,
            gpsCoords,
          });
          onProfileSaved(publicProfile);
          navigate('/connect', { replace: true });
        }}
      />
    </div>
  );
}
