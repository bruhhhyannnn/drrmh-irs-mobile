import { Button, Input, Select } from '@/components/ui';
import {
  useBystanderIncidentTypes,
  useCasualtyConditions,
  useClusters,
  useDamageConditions,
  useSubmitBystanderReport,
  useUnits,
} from '@/hooks';
import { BystanderReportFormData, bystanderReportSchema } from '@/lib';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Location from 'expo-location';
import { useNavigation, useRouter } from 'expo-router';
import { AlertTriangle, MapPin, Plus, Trash2 } from 'lucide-react-native';
import { useLayoutEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SEX_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Unknown', value: 'unknown' },
];

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function BystanderReportScreen() {
  const router = useRouter();
  const submitReport = useSubmitBystanderReport();

  const { data: incidentTypes = [] } = useBystanderIncidentTypes();
  const { data: clusters = [] } = useClusters();
  const { data: casualtyConditions = [] } = useCasualtyConditions();
  const { data: damageConditions = [] } = useDamageConditions();

  const [selectedClusterId, setSelectedClusterId] = useState('');
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  const { data: units = [] } = useUnits(selectedClusterId || undefined);

  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Emergency Report',
      subtitle: 'Anonymous · No account needed',
      headerIcon: AlertTriangle,
    } as any);
  }, [navigation]);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BystanderReportFormData>({
    resolver: zodResolver(bystanderReportSchema),
  });

  const {
    fields: missingFields,
    append: appendMissing,
    remove: removeMissing,
  } = useFieldArray({ control, name: 'report_missing_persons' });

  const {
    fields: casualtyFields,
    append: appendCasualty,
    remove: removeCasualty,
  } = useFieldArray({ control, name: 'report_casualties' });

  // ── GPS ───────────────────────────────────────────────────────────────────

  const handleGetLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to auto-fill your coordinates.'
        );
        return;
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = location.coords;
      setCoords({ latitude, longitude });
      setValue('latitude', latitude);
      setValue('longitude', longitude);
    } catch (err) {
      console.log(err);
      Alert.alert('Error', 'Could not get your location. Please try again.');
    } finally {
      setLocating(false);
    }
  };

  // ── Submit ────────────────────────────────────────────────────────────────

  const onSubmit = async (values: BystanderReportFormData) => {
    if (!values.incident_type_id) {
      Alert.alert('Required', 'Please select an incident type.');
      return;
    }
    if (!values.cluster_id) {
      Alert.alert('Required', 'Please select a cluster.');
      return;
    }
    if (!coords) {
      Alert.alert('Required', 'Please capture your location before submitting.');
      return;
    }

    try {
      await submitReport.mutateAsync({
        incident_type_id: values.incident_type_id,
        cluster_id: values.cluster_id,
        unit_id: values.unit_id || undefined,
        latitude: coords.latitude,
        longitude: coords.longitude,
        description: values.description || undefined,
        location_description: values.location_description || undefined,
        damage_condition_id: values.damage_condition_id || undefined,
        report_missing_persons: values.report_missing_persons
          .filter((p) => p.name.trim())
          .map((p) => ({
            name: p.name.trim(),
            age: p.age,
            sex: p.sex,
          })),
        report_casualties: values.report_casualties
          .filter((c) => c.condition_id)
          .map((c) => ({
            condition_id: c.condition_id,
            name: c.name,
            age: c.age,
            sex: c.sex,
          })),
      });

      Alert.alert(
        'Report Submitted',
        'Thank you. Your report has been received and will be reviewed by the emergency response team.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert(
        'Submission Failed',
        err instanceof Error ? err.message : 'Could not submit report. Please try again.'
      );
    }
  };

  // ── Options ───────────────────────────────────────────────────────────────

  const incidentTypeOptions = incidentTypes.map((t) => ({ label: t.name, value: t.id }));
  const clusterOptions = clusters.map((c) => ({ label: c.name, value: c.id }));
  const unitOptions = units.map((u) => ({ label: u.name, value: u.id }));
  const conditionOptions = casualtyConditions.map((c) => ({ label: c.name, value: c.id }));
  const damageOptions = damageConditions.map((d) => ({ label: d.name, value: d.id }));

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* Header — absolute so scroll content flows behind it */}
        <View className="flex-row items-center justify-center gap-3 px-5 py-4">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-600">
            <AlertTriangle size={20} color="#fff5f5" />
          </View>
          <Text className="text-xl font-bold text-gray-900 dark:text-white">Emergency Report</Text>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Incident Type ─────────────────────────────────────────────── */}
          <SectionCard title="Incident" accent>
            <Controller
              control={control}
              name="incident_type_id"
              render={({ field: { value, onChange } }) => (
                <Select
                  label="Incident Type *"
                  placeholder="What type of emergency is this?"
                  options={incidentTypeOptions}
                  value={value}
                  onChange={onChange}
                  error={errors.incident_type_id?.message}
                />
              )}
            />
          </SectionCard>

          {/* ── Location ──────────────────────────────────────────────────── */}
          <SectionCard title="Location">
            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              Your Location *
            </Text>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleGetLocation}
              disabled={locating}
              className={`flex-row items-center justify-center gap-2 rounded-xl border py-3.5 ${
                coords
                  ? 'border-green-300 bg-green-50 dark:border-green-800 dark:bg-green-950'
                  : 'border-brand-200 bg-brand-50 dark:border-brand-800 dark:bg-brand-950'
              }`}
            >
              {locating ? (
                <ActivityIndicator size="small" color="#dc2626" />
              ) : (
                <MapPin size={18} color={coords ? '#16a34a' : '#dc2626'} />
              )}
              <Text
                className={`text-sm font-semibold ${
                  coords
                    ? 'text-green-700 dark:text-green-400'
                    : 'text-brand-700 dark:text-brand-400'
                }`}
              >
                {locating
                  ? 'Getting your location...'
                  : coords
                    ? 'Location captured — tap to update'
                    : 'Get My Location'}
              </Text>
            </TouchableOpacity>

            {/* TODO: render map here not just texts */}
            {coords && (
              <View className="mt-3 rounded-xl bg-gray-100 px-4 py-3 dark:bg-gray-800">
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Lat: {coords.latitude.toFixed(6)}
                </Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Lng: {coords.longitude.toFixed(6)}
                </Text>
              </View>
            )}
          </SectionCard>

          {/* ── Cluster & Unit ────────────────────────────────────────────── */}
          <SectionCard title="Cluster / Unit">
            <View className="gap-3">
              <Controller
                control={control}
                name="cluster_id"
                render={({ field: { value, onChange } }) => (
                  <Select
                    label="Cluster *"
                    placeholder="Select cluster"
                    options={clusterOptions}
                    value={value}
                    onChange={(v) => {
                      onChange(v);
                      setSelectedClusterId(v);
                      setValue('unit_id', undefined);
                    }}
                    error={errors.cluster_id?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="unit_id"
                render={({ field: { value, onChange } }) => (
                  <Select
                    label="Unit (optional)"
                    placeholder={selectedClusterId ? 'Select unit' : 'Select cluster first'}
                    options={unitOptions}
                    value={value}
                    onChange={onChange}
                    disabled={!selectedClusterId}
                  />
                )}
              />
            </View>
          </SectionCard>

          {/* ── Description ──────────────────────────────────────────────── */}
          <SectionCard title="Additional Details">
            <View className="gap-3">
              <Controller
                control={control}
                name="location_description"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Location Description (optional)"
                    placeholder="e.g. Near the main gate, beside the flagpole"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="description"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Description (optional)"
                    placeholder="Briefly describe what happened..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    numberOfLines={4}
                    style={{ textAlignVertical: 'top' }}
                  />
                )}
              />
            </View>
          </SectionCard>

          {/* ── Missing Persons ───────────────────────────────────────────── */}
          <SectionCard title="Missing Persons">
            <View className="gap-3">
              {missingFields.map((field, index) => (
                <View
                  key={field.id}
                  className="gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      Person {index + 1}
                    </Text>
                    <TouchableOpacity
                      onPress={() => removeMissing(index)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Trash2 size={15} color="#ef4444" />
                    </TouchableOpacity>
                  </View>

                  <Controller
                    control={control}
                    name={`report_missing_persons.${index}.name`}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        label="Full Name"
                        placeholder="e.g. Juan dela Cruz"
                        value={value}
                        onChangeText={onChange}
                      />
                    )}
                  />

                  <View className="flex-row gap-2">
                    <View className="flex-1">
                      <Controller
                        control={control}
                        name={`report_missing_persons.${index}.age`}
                        render={({ field: { value, onChange } }) => (
                          <Input
                            label="Age"
                            placeholder="e.g. 32"
                            value={String(value ?? '')}
                            onChangeText={(t) => onChange(parseInt(t, 10) || 0)}
                            keyboardType="numeric"
                            maxLength={3}
                          />
                        )}
                      />
                    </View>
                    <View className="flex-1">
                      <Controller
                        control={control}
                        name={`report_missing_persons.${index}.sex`}
                        render={({ field: { value, onChange } }) => (
                          <Select
                            label="Sex"
                            placeholder="Select"
                            options={SEX_OPTIONS}
                            value={value}
                            onChange={onChange}
                          />
                        )}
                      />
                    </View>
                  </View>
                </View>
              ))}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => appendMissing({ name: '', age: 0, sex: 'unknown' })}
                className="flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 dark:border-gray-600"
              >
                <Plus size={16} color="#667085" />
                <Text className="text-sm text-gray-500 dark:text-gray-400">Add Missing Person</Text>
              </TouchableOpacity>
            </View>
          </SectionCard>

          {/* ── Casualties ────────────────────────────────────────────────── */}
          <SectionCard title="Casualties">
            <View className="gap-3">
              {casualtyFields.map((field, index) => (
                <View
                  key={field.id}
                  className="gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      Casualty {index + 1}
                    </Text>
                    <TouchableOpacity
                      onPress={() => removeCasualty(index)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Trash2 size={15} color="#ef4444" />
                    </TouchableOpacity>
                  </View>

                  <Controller
                    control={control}
                    name={`report_casualties.${index}.condition_id`}
                    render={({ field: { value, onChange } }) => (
                      <Select
                        label="Condition"
                        placeholder="Select condition"
                        options={conditionOptions}
                        value={value}
                        onChange={onChange}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name={`report_casualties.${index}.name`}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        label="Full Name"
                        placeholder="e.g. Maria Santos"
                        value={value}
                        onChangeText={onChange}
                      />
                    )}
                  />

                  <View className="flex-row gap-2">
                    <View className="flex-1">
                      <Controller
                        control={control}
                        name={`report_casualties.${index}.age`}
                        render={({ field: { value, onChange } }) => (
                          <Input
                            label="Age"
                            placeholder="e.g. 45"
                            value={String(value ?? '')}
                            onChangeText={(t) => onChange(parseInt(t, 10) || 0)}
                            keyboardType="numeric"
                            maxLength={3}
                          />
                        )}
                      />
                    </View>
                    <View className="flex-1">
                      <Controller
                        control={control}
                        name={`report_casualties.${index}.sex`}
                        render={({ field: { value, onChange } }) => (
                          <Select
                            label="Sex"
                            placeholder="Select"
                            options={SEX_OPTIONS}
                            value={value}
                            onChange={onChange}
                          />
                        )}
                      />
                    </View>
                  </View>
                </View>
              ))}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  appendCasualty({
                    condition_id: '',
                    name: '',
                    age: 0,
                    sex: 'unknown',
                  })
                }
                className="flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 dark:border-gray-600"
              >
                <Plus size={16} color="#6b7280" />
                <Text className="text-sm text-gray-500 dark:text-gray-400">Add Casualty</Text>
              </TouchableOpacity>
            </View>
          </SectionCard>

          {/* ── Damages ───────────────────────────────────────────────────── */}
          <SectionCard title="Structural Damage">
            <Controller
              control={control}
              name="damage_condition_id" // ← top-level now, not report_damages.0.damage_condition_id
              render={({ field: { value, onChange } }) => (
                <Select
                  placeholder="Select damage type"
                  options={damageOptions}
                  value={value}
                  onChange={onChange}
                />
              )}
            />
          </SectionCard>

          {/* ── Disclaimer ────────────────────────────────────────────────── */}
          <View className="rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-950">
            <Text className="text-sm leading-relaxed text-amber-700 dark:text-amber-400">
              <Text className="font-semibold">Anonymous submission. </Text>
              Your identity will not be stored. This report will be reviewed by the DRRM-H Emergency
              Response Team. For life-threatening emergencies, call{' '}
              <Text className="font-bold">911</Text> immediately.
            </Text>
          </View>

          {/* ── Submit ────────────────────────────────────────────────────── */}
          <Button
            onPress={handleSubmit(onSubmit)}
            loading={submitReport.isPending}
            className="mt-2 w-full"
            size="lg"
          >
            Submit Emergency Report
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Section card wrapper ─────────────────────────────────────────────────────

function SectionCard({
  title,
  children,
  accent = false,
}: {
  title: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <View className="flex gap-2">
      <Text
        className={`ml-5 text-base font-semibold ${
          accent ? 'text-brand-700 dark:text-brand-400' : 'text-gray-500'
        }`}
      >
        {title}
      </Text>
      <View
        className={`rounded-2xl border p-4 shadow-sm ${
          accent
            ? 'border-brand-200 bg-brand-50 dark:border-brand-700 dark:bg-brand-900'
            : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
        }`}
      >
        {children}
      </View>
    </View>
  );
}
