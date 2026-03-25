<script lang="ts">
  import { onMount } from 'svelte';
  import { Save, User } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { getUserInfo, type UserInfo, getProfile, updateProfile } from '$lib/api/client';
  import type { ProfileResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';

  let userInfo = $state<UserInfo | null>(null);
  let profile = $state<ProfileResource | null>(null);
  let loading = $state(true);
  let saving = $state(false);

  onMount(async () => {
    try {
      const [user, profileData] = await Promise.all([getUserInfo(), getProfile()]);
      userInfo = user;
      profile = profileData;
    } catch (error) {
      handleError(error, {
        operation: 'load profile',
        component: 'ProfileInformationCard',
        toast: 'Failed to load profile',
      });
    } finally {
      loading = false;
    }
  });

  async function saveProfile() {
    if (!profile || saving) return;

    if (profile.bio && profile.bio.length > 256) {
      toast.error('Bio must be 256 characters or less');
      return;
    }

    saving = true;
    try {
      profile = await updateProfile({
        name: profile.name || null,
        profile_picture: profile.profile_picture || null,
        bio: profile.bio || null,
        website: profile.website || null,
        github: profile.github || null,
        profile_visibility: profile.profile_visibility || null,
      });

      toast.success('Profile updated successfully');
    } catch (error) {
      handleError(error, {
        operation: 'update profile',
        component: 'ProfileInformationCard',
        toast: 'Failed to update profile',
      });
    } finally {
      saving = false;
    }
  }
</script>

<SettingsCard
  id="profile-information"
  title="Profile Information"
  description="Customize your public profile with your display name, bio, and social links. This information will be visible on your public profile page."
>
  {#if loading}
    <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
      <span class="loading loading-spinner"></span>
      <span>{t(m.profile_loadingProfile)}</span>
    </div>
  {:else if profile}
    <div class="mt-4 space-y-4">
      <div>
        <label for="profile-name" class="label">
          <span class="label-text font-medium">{t(m.profile_displayName)}</span>
        </label>
        <input
          id="profile-name"
          type="text"
          bind:value={profile.name}
          placeholder={userInfo?.name ||
            userInfo?.email?.split('@')[0] ||
            userInfo?.owner ||
            'Your name'}
          class="input input-bordered w-full"
          maxlength="100"
        />
        <div class="label">
          <span class="label-text-alt opacity-70">
            If not set, will default to your OAuth name or username
          </span>
        </div>
      </div>

      <div>
        <label for="profile-picture" class="label">
          <span class="label-text font-medium">{t(m.profile_pictureUrl)}</span>
        </label>
        <input
          id="profile-picture"
          type="url"
          bind:value={profile.profile_picture}
          placeholder={userInfo?.image || 'https://example.com/avatar.jpg'}
          class="input input-bordered w-full font-mono"
          maxlength="500"
        />
        <div class="label">
          <span class="label-text-alt opacity-70">
            If not set, will use your OAuth provider image or Gravatar
          </span>
        </div>
      </div>

      <div>
        <label for="profile-bio" class="label">
          <span class="label-text font-medium">Bio</span>
          <span class="label-text-alt">{profile.bio?.length || 0}/256</span>
        </label>
        <textarea
          id="profile-bio"
          bind:value={profile.bio}
          placeholder={t(m.profile_description)}
          class="textarea textarea-bordered w-full"
          rows="3"
          maxlength="256"
        ></textarea>
      </div>

      <div>
        <label for="profile-website" class="label">
          <span class="label-text font-medium">Website</span>
        </label>
        <input
          id="profile-website"
          type="url"
          bind:value={profile.website}
          placeholder="https://yourwebsite.com"
          class="input input-bordered w-full font-mono"
          maxlength="500"
        />
      </div>

      <div>
        <label for="profile-github" class="label">
          <span class="label-text font-medium">GitHub</span>
        </label>
        <input
          id="profile-github"
          type="text"
          bind:value={profile.github}
          placeholder="username or https://github.com/username"
          class="input input-bordered w-full font-mono"
          maxlength="100"
        />
      </div>

      <div class="flex items-center gap-4 pt-2">
        <button class="btn btn-primary" onclick={saveProfile} disabled={saving}>
          {#if saving}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Save class="w-4 h-4" />
          {/if}
          Save Profile
        </button>

        {#if userInfo?.owner}
          <a href="/u/{userInfo.owner}" target="_blank" class="btn btn-ghost gap-2">
            <User class="w-4 h-4" />
            View Public Profile
          </a>
        {/if}
      </div>
    </div>
  {/if}
</SettingsCard>
