import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { RouteForm } from '@/components/RouteForm';
import { useI18n } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';

export default function EditRouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, update, sessions } = useRoutes();
  const { t } = useI18n();
  const route = get(Number(id));
  if (!route) return null;
  // The send comes last: it can't be moved to before an earlier session.
  const { sentAt } = route;
  const sentMin = sentAt ? sessions(route.id).filter((s) => s.day < sentAt).at(-1)?.day : undefined;

  return (
    <RouteForm
      title={t.form.editTitle}
      initial={route}
      sentMin={sentMin}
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
