/**
 * License Store - Manages custom licenses and provides merged license options
 */

import type { CustomLicenseResource } from '$shared/types';
import { LICENSES } from '@pixflare/config';
import {
  listCustomLicenses as fetchCustomLicenses,
  createCustomLicense as apiCreateLicense,
  updateCustomLicense as apiUpdateLicense,
  deleteCustomLicense as apiDeleteLicense,
} from '$lib/api/client';
import type { CreateCustomLicenseRequest, UpdateCustomLicenseRequest } from '$shared/types';
import { handleWarn } from '$lib/utils/errors';

export interface LicenseOption {
  key: string;
  name: string;
  description: string;
  isCustom: boolean;
}

class LicenseStore {
  customLicenses = $state<CustomLicenseResource[]>([]);
  loading = $state(false);
  loaded = $state(false);

  get allLicenseOptions(): LicenseOption[] {
    const presets: LicenseOption[] = LICENSES.map((l) => ({
      key: l.key,
      name: l.name,
      description: l.description,
      isCustom: false,
    }));

    const custom: LicenseOption[] = this.customLicenses.map((l) => ({
      key: `custom:${l.id}`,
      name: l.name,
      description: l.spdx_identifier || 'Custom license',
      isCustom: true,
    }));

    return [...presets, ...custom];
  }

  getLicenseDisplayName(key: string): string {
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const custom = this.customLicenses.find((l) => l.id === id);
      return custom?.name || key;
    }
    return LICENSES.find((l) => l.key === key)?.name || key;
  }

  async load(): Promise<void> {
    if (this.loaded || this.loading) return;
    this.loading = true;

    try {
      const response = await fetchCustomLicenses();
      this.customLicenses = response.data;
      this.loaded = true;
    } catch (err) {
      handleWarn(err, { operation: 'load custom licenses', component: 'LicenseStore' });
    } finally {
      this.loading = false;
    }
  }

  async create(data: CreateCustomLicenseRequest): Promise<CustomLicenseResource> {
    const license = await apiCreateLicense(data);
    this.customLicenses = [license, ...this.customLicenses];
    return license;
  }

  async update(id: string, data: UpdateCustomLicenseRequest): Promise<CustomLicenseResource> {
    const license = await apiUpdateLicense(id, data);
    this.customLicenses = this.customLicenses.map((l) => (l.id === id ? license : l));
    return license;
  }

  async remove(id: string, onDelete?: (deletedKey: string) => void): Promise<void> {
    await apiDeleteLicense(id);
    this.customLicenses = this.customLicenses.filter((l) => l.id !== id);
    onDelete?.(`custom:${id}`);
  }
}

export const licenseStore = new LicenseStore();
