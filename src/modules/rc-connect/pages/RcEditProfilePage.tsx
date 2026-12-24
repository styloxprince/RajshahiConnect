import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { RcProfileForm } from '../components/RcProfileForm';
import { getMyPrivateProfile, saveRcProfile } from '../services/rcProfileService';
import type { RcPrivateProfile, RcPublicProfile } from '../types';
import { isValidRajshahiArea } from '../utils/rcHelpers';

interface RcEditProfilePageProps {
  profile: RcPublicProfile;
  onProfileSaved: (profile: RcPublicProfile) => void;
}

export function RcEditProfilePage({
  profile,
  onProfileSaved,
}: RcEditProfilePageProps) {
  const navigate = useNavigate();
  const [priv, setPriv] = useState<RcPrivateProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const data = await getMyPrivateProfile();
        setPriv(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E7E4DF]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
      </div>
    );
  }

  const storedArea = (priv?.cityArea || profile.cityArea || '').trim();
  const validStoredArea = isValidRajshahiArea(storedArea) ? storedArea : '';
  const legacyOutOfCityArea = storedArea && !validStoredArea ? storedArea : undefined;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/connect/profile"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E4DF] bg-white text-[#52525B] hover:text-[#18181B]"
          aria-label="প্রোফাইলে ফিরুন"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-[22px] font-bold text-[#18181B]">প্রোফাইল সম্পাদনা</h1>
          <p className="text-[13px] text-[#71717A]">
            আপনার তথ্য, গ্যালারি ও প্রাইভেসি নিয়ন্ত্রণ করুন।
          </p>
        </div>
      </div>

      <RcProfileForm
        mode="edit"
        legacyOutOfCityArea={legacyOutOfCityArea}
        initialValues={{
          displayName: profile.displayName,
          username: profile.username,
          dateOfBirth: priv?.dateOfBirth || '',
          gender: profile.gender,
          cityArea: validStoredArea,
          photoUrl: profile.photoUrl,
          coverUrl: profile.coverUrl,
          gallery: profile.gallery,
          phone: priv?.phone || '',
          privacy: profile.privacy,
        }}
        submitLabel="পরিবর্তন সংরক্ষণ করুন"
        onSubmit={async (values, gpsCoords) => {
          const { publicProfile } = await saveRcProfile(values, {
            existingUsername: profile.username,
            gpsCoords,
          });
          onProfileSaved(publicProfile);
          navigate('/connect/profile');
        }}
      />
    </div>
  );
}
