import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';

import en from '~/assets/locales/en.json';

import DeployPipelinePopup from './DeployPipelinePopup.vue';

const deployPipeline = vi.fn();
vi.mock('~/compositions/useApiClient', () => ({
  default: () => ({ deployPipeline }),
}));

const push = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en },
});

async function deployTo(environment: string) {
  const wrapper = mount(DeployPipelinePopup, {
    props: { open: true, pipelineNumber: '7' },
    global: {
      plugins: [i18n],
      provide: { repo: ref({ id: 1 }) },
      config: { errorHandler: () => {} },
    },
  });
  await flushPromises();
  await wrapper.find('input').setValue(environment);
  await wrapper.find('form').trigger('submit');
  await flushPromises();
  return wrapper;
}

describe('deploy pipeline popup', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('closes and opens the new pipeline', async () => {
    deployPipeline.mockResolvedValue({ number: 8 });
    const wrapper = await deployTo('production');

    expect(deployPipeline).toHaveBeenCalledWith(1, '7', expect.objectContaining({ environment: 'production' }));
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(push).toHaveBeenCalledWith({ name: 'repo-pipeline', params: { pipelineId: 8 } });
  });

  it('shows the form with the entered values again if the deployment fails', async () => {
    deployPipeline.mockRejectedValue(new Error('failed'));
    const wrapper = await deployTo('production');

    expect(wrapper.emitted('close')).toBeUndefined();
    expect(push).not.toHaveBeenCalled();
    expect(wrapper.find('form').exists()).toBe(true);
    expect(wrapper.find('input').element.value).toBe('production');
  });
});
