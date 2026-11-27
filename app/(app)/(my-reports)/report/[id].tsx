import { ReportForm } from '@/components/reports';
import { Button } from '@/components/ui';
import { useReport, useUpdateReport } from '@/hooks';
import { reportSchema, type ReportFormData } from '@/lib';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function EditReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: report, isPending, error } = useReport(id);
  const updateReport = useUpdateReport(id);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    values: report
      ? {
          event_id: report.event_id,
          cluster_id: report.cluster_id,
          unit_id: report.unit_id ?? undefined,
          faculty_members: report.faculty_members,
          admin_members: report.admin_members,
          reps_members: report.reps_members,
          ra_members: report.ra_members,
          students: report.students,
          philcare_staff: report.philcare_staff,
          security_personnel: report.security_personnel,
          construction_workers: report.construction_workers,
          tenants: report.tenants,
          health_workers: report.health_workers,
          non_academic_staff: report.non_academic_staff,
          guests: report.guests,
          damage_condition_id: report.damage_condition_id ?? undefined,
          report_casualties: report.casualties.map((c) => ({
            condition_id: c.condition_id,
            name: c.name,
            age: c.age ?? 0,
            sex: (c.sex as 'male' | 'female' | 'unknown') ?? 'unknown',
          })),
          report_missing_persons: report.missing_persons.map((mp) => ({
            name: mp.name,
            age: mp.age ?? 0,
            sex: (mp.sex as 'male' | 'female' | 'unknown') ?? 'unknown',
          })),
        }
      : undefined,
  });

  const onSubmit = async (data: ReportFormData) => {
    try {
      await updateReport.mutateAsync(data);
      Alert.alert('Updated', 'Report updated successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to update report');
    }
  };

  if (isPending) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <ActivityIndicator size="large" color="#7f1616" />
      </SafeAreaView>
    );
  }

  if (error || !report) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-50 px-6 dark:bg-gray-950">
        <Text className="text-center text-sm text-red-500">
          {error?.message ?? 'Report not found'}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView className="flex-1 px-4" contentContainerStyle={{ paddingBottom: 32 }}>
          <View className="py-5">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">Edit Report</Text>
            <Text className="text-sm text-gray-500 dark:text-gray-400">{report.event.name}</Text>
          </View>

          {/* Read-only info */}
          <View className="mb-4 rounded-2xl border border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <View className="flex-row justify-between">
              <Text className="text-sm text-gray-500 dark:text-gray-400">Cluster</Text>
              <Text className="text-sm font-medium text-gray-900 dark:text-white">
                {report.cluster.name}
              </Text>
            </View>
            {report.unit && (
              <View className="mt-2 flex-row justify-between">
                <Text className="text-sm text-gray-500 dark:text-gray-400">Unit</Text>
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {report.unit.name}
                </Text>
              </View>
            )}
            {report.location_name && (
              <View className="mt-2 flex-row justify-between">
                <Text className="text-sm text-gray-500 dark:text-gray-400">Location</Text>
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {report.location_name}
                </Text>
              </View>
            )}
          </View>

          <View className="gap-4">
            <ReportForm control={control} errors={errors} />
          </View>

          <View className="mt-6 flex-row gap-3">
            <Button variant="secondary" onPress={() => router.back()} className="flex-1">
              Cancel
            </Button>
            <Button
              onPress={handleSubmit(onSubmit)}
              loading={updateReport.isPending}
              className="flex-1"
            >
              Save Changes
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
