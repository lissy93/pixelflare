<script lang="ts">
  import { Info, Trash2 } from '@lucide/svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
</script>

<SettingsCard
  id="deletion-intro"
  title="Your Data, Your Control"
  description="You have full control over your data. Use the tools below to manage and delete your content as needed."
>
  <div class="mt-4 space-y-3">
    <div class="alert alert-info alert-soft">
      <Info class="w-5 h-5" />
      <span class="text-sm">
        After you remove an image, it will be placed to the recycle bin and queued for deletion.
        <br />
        You can view the recycle bin at anytime, to either restore or immediately and permanently eradicate
        images.
      </span>
    </div>

    <a href="/app/recycle-bin" class="btn btn-primary gap-2 w-full sm:w-auto">
      <Trash2 class="w-4 h-4" />
      View Recycle Bin
    </a>
  </div>
</SettingsCard>
