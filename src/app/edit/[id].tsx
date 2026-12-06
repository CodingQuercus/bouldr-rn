import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { RouteForm } from '@/components/RouteForm';
import { useI18n } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';

export default function EditRouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, update } = useRoutes();
  const { t } = useI18n();
  const route = get(Number(id));
  if (!route) return null;

  return (
    <RouteForm
      title={t.form.editTitle}
      initial={route}
      onCancel={() => router.back()}
      footer={(submit) => (
        <Button
          label={t.form.saveChanges}
          onPress={() =>
            submit(async (input) => {
              await update(route.id, input);
              router.back();
            })
          }
        />
      )}
    />
  );
}
