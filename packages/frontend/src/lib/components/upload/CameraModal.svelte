<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Camera, RefreshCw, X } from 'lucide-svelte';
  import type Uppy from '@uppy/core';
  import Modal from '$lib/components/ui/Modal.svelte';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    uppy: Uppy | null;
    onClose: () => void;
  }

  // eslint-disable-next-line prefer-const
  let { isOpen = $bindable(), uppy, onClose }: Props = $props();

  let videoRef = $state<HTMLVideoElement>();
  let canvasRef = $state<HTMLCanvasElement>();
  let stream = $state<MediaStream | null>(null);
  let facingMode = $state<'user' | 'environment'>('user');
  let isCapturing = $state(false);
  let hasMultipleCameras = $state(false);

  async function startCamera() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error(t(m.toast_camera_notSupported));
        return false;
      }

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });

      stream = newStream;

      if (videoRef) {
        videoRef.srcObject = newStream;
      }

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((device) => device.kind === 'videoinput');
      hasMultipleCameras = videoDevices.length > 1;

      return true;
    } catch (err) {
      console.error('Failed to start camera:', err);
      const error = err as Error & { name: string };

      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error(t(m.toast_camera_permissionDenied));
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        toast.error(t(m.toast_camera_notFound));
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        toast.error(t(m.toast_camera_inUse));
      } else if (error.name === 'OverconstrainedError') {
        toast.error(t(m.toast_camera_notReadable));
      } else {
        handleError(error, { operation: 'Start camera', component: 'CameraModal' });
        toast.error(t(m.toast_camera_error));
      }

      return false;
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
    if (videoRef) {
      videoRef.srcObject = null;
    }
  }

  async function switchCamera() {
    stopCamera();
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    await startCamera();
  }

  async function capturePhoto() {
    if (!videoRef || !canvasRef || !uppy || isCapturing) return;

    try {
      isCapturing = true;

      if (videoRef.videoWidth === 0 || videoRef.videoHeight === 0) {
        throw new Error('Invalid video dimensions');
      }

      canvasRef.width = videoRef.videoWidth;
      canvasRef.height = videoRef.videoHeight;

      const ctx = canvasRef.getContext('2d');
      if (!ctx) throw new Error('Failed to get canvas context');

      ctx.drawImage(videoRef, 0, 0);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvasRef?.toBlob(resolve, 'image/jpeg', 0.92);
      });

      if (!blob) throw new Error('Failed to capture photo');

      const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });

      uppy.addFile({ name: file.name, type: file.type, data: file });

      toast.success(t(m.toast_photo_success));
      onClose();
    } catch (err) {
      console.error('Failed to capture photo:', err);
      const error = err as Error;

      if (error.message?.includes('duplicate')) {
        toast.warning(t(m.toast_photo_alreadyQueued));
      } else {
        handleError(error, { operation: 'Capture photo', component: 'CameraModal' });
        toast.error(t(m.toast_photo_error));
      }
    } finally {
      isCapturing = false;
    }
  }

  function handleClose() {
    stopCamera();
    onClose();
  }

  $effect(() => {
    if (isOpen && !stream) {
      startCamera();
    } else if (!isOpen && stream) {
      stopCamera();
    }
  });

  onDestroy(() => {
    stopCamera();
  });
</script>

<Modal {isOpen} title={t(m.camera_modalTitle)} maxWidth="2xl" onClose={handleClose}>
  <div class="space-y-4">
    <div class="relative bg-black rounded-lg overflow-hidden aspect-video">
      <video
        bind:this={videoRef}
        autoplay
        playsinline
        muted
        class="w-full h-full object-cover"
        aria-label={t(m.camera_preview)}
      ></video>

      <canvas bind:this={canvasRef} class="hidden" aria-hidden="true"></canvas>

      {#if stream}
        <div class="absolute bottom-4 left-0 right-0 flex justify-center items-center gap-4">
          {#if hasMultipleCameras}
            <button
              type="button"
              onclick={switchCamera}
              class="btn btn-circle btn-secondary"
              title={t(m.camera_switchCamera)}
              aria-label={t(m.camera_switchCamera)}
            >
              <RefreshCw class="w-5 h-5" />
            </button>
          {/if}

          <button
            type="button"
            onclick={capturePhoto}
            disabled={isCapturing}
            class="btn btn-circle btn-lg btn-primary"
            title={t(m.camera_capturePhoto)}
            aria-label={t(m.camera_capturePhoto)}
          >
            {#if isCapturing}
              <div class="loading loading-spinner"></div>
            {:else}
              <Camera class="w-6 h-6" />
            {/if}
          </button>
        </div>
      {:else}
        <div class="absolute inset-0 flex items-center justify-center">
          <div class="text-center text-white">
            <div class="loading loading-spinner loading-lg mb-4"></div>
            <p class="text-sm opacity-80">{t(m.camera_starting)}</p>
          </div>
        </div>
      {/if}
    </div>

    <div class="text-sm opacity-70 text-center">
      <p>{t(m.camera_instructions)}</p>
      {#if hasMultipleCameras}
        <p class="mt-1">{t(m.camera_instructionsSwitch)}</p>
      {/if}
    </div>
  </div>

  {#snippet actions()}
    <button type="button" onclick={handleClose} class="btn btn-ghost">
      <X class="w-4 h-4" />
      {t(m.camera_modalCancel)}
    </button>
  {/snippet}
</Modal>
