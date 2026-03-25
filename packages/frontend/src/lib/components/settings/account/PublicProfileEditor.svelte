<script lang="ts">
  import { onMount } from 'svelte';
  import { Save, User } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { getUserInfo, type UserInfo, getProfile, updateProfile } from '$lib/api/client';
  import type { ProfileResource } from '@pixflare/shared/types';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let userInfo: UserInfo | null = $state(null);
  let profile: ProfileResource | null = $state(null);
  let profileLoading = $state(true);
  let profileSaving = $state(false);
  let profileError = $state('');
  let profileSuccess = $state('');

  onMount(async () => {
    userInfo = await getUserInfo();

    try {
      profile = await getProfile();
    } catch (error) {
      handleError(error, {
        operation: 'load profile',
        component: 'PublicProfileEditor',
        toast: 'Failed to load profile',
      });
    } finally {
      profileLoading = false;
    }
  });

  async function saveProfile() {
    if (!profile) return;

    profileSaving = true;
    profileError = '';
    profileSuccess = '';

    try {
      if (profile.bio && profile.bio.length > 256) {
        profileError = 'Bio must be 256 characters or less';
        profileSaving = false;
        return;
      }

      profile = await updateProfile({
        name: profile.name || null,
        profile_picture: profile.profile_picture || null,
        bio: profile.bio || null,
        website: profile.website || null,
        github: profile.github || null,
        profile_visibility: profile.profile_visibility || null,
      });

      profileSuccess = 'Profile updated successfully';
      setTimeout(() => (profileSuccess = ''), 3000);
    } catch (error) {
      profileError = error instanceof Error ? error.message : 'Failed to update profile';
    } finally {
      profileSaving = false;
    }
  }
</script>

<SettingsCard
  id="account-profile"
  title={t(m.profile_publicProfile)}
  description="Configure your public profile that can be viewed at /u/{userInfo?.owner}. Set your display name, bio, and social links."
>
  {#if profileLoading}
    <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
      <span class="loading loading-spinner"></span>
      <span>{t(m.profile_loadingProfile)}</span>
    </div>
  {:else if profile}
    <div class="mt-4 space-y-4">
      {#if profileSuccess}
        <div class="alert alert-success">
          <span>{profileSuccess}</span>
        </div>
      {/if}

      {#if profileError}
        <div class="alert alert-error">
          <span>{profileError}</span>
        </div>
      {/if}

      <div>
        <label for="profile-visibility" class="label">
          <span class="label-text font-medium">{t(m.profile_visibility)}</span>
        </label>
        <select
          id="profile-visibility"
          bind:value={profile.profile_visibility}
          class="select select-bordered w-full"
        >
          <option value="public">{t(m.profile_visibilityPublic)}</option>
          <option value="private">{t(m.profile_visibilityPrivate)}</option>
        </select>
        <div class="label">
          <span class="label-text-alt opacity-70 break-words truncate whitespace-normal">
            When set to private, your public profile page will not be accessible
          </span>
        </div>
      </div>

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
          <span class="label-text-alt opacity-70 break-words truncate whitespace-normal">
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
          <span class="label-text-alt opacity-70 break-words truncate whitespace-normal">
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

      <div class="flex items-center gap-4">
        <button class="btn btn-primary" onclick={saveProfile} disabled={profileSaving}>
          {#if profileSaving}
            <span class="loading loading-spinner loading-sm"></span>
          {:else}
            <Save class="w-4 h-4" />
          {/if}
          Save Profile
        </button>

        {#if userInfo?.owner}
          <a href="/u/{userInfo.owner}" target="_blank" class="btn btn-ghost">
            <User class="w-4 h-4" />
            View Public Profile
          </a>
        {/if}
      </div>
    </div>
  {/if}
</SettingsCard>
