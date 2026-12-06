import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { RouteForm } from '@/components/RouteForm';
import { success } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';

export default function NewRouteScreen() {
  const { add } = useRoutes();
  const { t } = useI18n();
  return (
    <RouteForm
      title={t.form.newTitle}
      onCancel={() => router.back()}
      footer={(submit) => (
        <>
          <Button
            label={t.form.saveProject}
            onPress={() =>
              submit(async (input) => {
                await add(input);
                success();
                router.back();
              })
            }
          />
          <Button
            label={t.form.alreadySent}
            variant="plain"
            onPress={() =>
              submit(async (input) => {
                await add(input, true);
                success();
                router.dismissTo('/log');
              })
            }
          />
        </>
      )}
    />
  );
}
