import { Input, Select } from '@/components/ui';
import { useCasualtyConditions, useDamageConditions } from '@/hooks';
import { type ReportFormData } from '@/lib';
import { HEADCOUNT_FIELDS } from '@/types';
import { Controller, useFieldArray, type Control, type FieldErrors } from 'react-hook-form';
import { Text, TouchableOpacity, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';

const SEX_OPTIONS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Unknown', value: 'unknown' },
];

interface ReportFormProps {
  control: Control<ReportFormData>;
  errors: FieldErrors<ReportFormData>;
}

export function ReportForm({ control, errors }: ReportFormProps) {
  const { data: casualtyConditions = [] } = useCasualtyConditions();
  const { data: damageConditions = [] } = useDamageConditions();

  const casualtyOptions = casualtyConditions.map((c) => ({ label: c.name, value: c.id }));
  const damageOptions = damageConditions.map((d) => ({ label: d.name, value: d.id }));

  const {
    fields: casualtyFields,
    append: appendCasualty,
    remove: removeCasualty,
  } = useFieldArray({ control, name: 'report_casualties' });

  const {
    fields: missingFields,
    append: appendMissing,
    remove: removeMissing,
  } = useFieldArray({ control, name: 'report_missing_persons' });

  return (
    <>
      {/* ── Headcount ─────────────────────────────────────────────────────────── */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Text className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
          Headcount
        </Text>
        <View className="flex-row flex-wrap gap-3">
          {HEADCOUNT_FIELDS.map((field) => (
            <Controller
              key={field.key}
              control={control}
              name={field.key}
              render={({ field: { value, onChange } }) => (
                <View className="w-[48%] flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-sm text-gray-700 dark:text-gray-300">
                    {field.label}
                  </Text>
                  <Input
                    value={String(value ?? 0)}
                    onChangeText={(t) => onChange(parseInt(t, 10) || 0)}
                    keyboardType="numeric"
                    className="w-20"
                    error={errors[field.key]?.message}
                  />
                </View>
              )}
            />
          ))}
        </View>
      </View>

      {/* ── Casualties ────────────────────────────────────────────────────────── */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Text className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
          Casualties
        </Text>
        <View className="gap-3">
          {casualtyFields.map((field, index) => (
            <View
              key={field.id}
              className="gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900"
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
                    options={casualtyOptions}
                    value={value}
                    onChange={onChange}
                    error={errors.report_casualties?.[index]?.condition_id?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name={`report_casualties.${index}.name`}
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Full Name"
                    placeholder="e.g. Juan dela Cruz"
                    value={value}
                    onChangeText={onChange}
                    error={errors.report_casualties?.[index]?.name?.message}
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
                        placeholder="e.g. 32"
                        value={String(value ?? '')}
                        onChangeText={(t) => onChange(parseInt(t, 10) || 0)}
                        keyboardType="numeric"
                        maxLength={3}
                        error={errors.report_casualties?.[index]?.age?.message}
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
            onPress={() => appendCasualty({ condition_id: '', name: '', age: 0, sex: 'unknown' })}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 dark:border-gray-600"
          >
            <Plus size={16} color="#667085" />
            <Text className="text-sm text-gray-500 dark:text-gray-400">Add Casualty</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Missing Persons ───────────────────────────────────────────────────── */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Text className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
          Missing Persons
        </Text>
        <View className="gap-3">
          {missingFields.map((field, index) => (
            <View
              key={field.id}
              className="gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900"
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
                    error={errors.report_missing_persons?.[index]?.name?.message}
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
                        error={errors.report_missing_persons?.[index]?.age?.message}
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
      </View>

      {/* ── Damage Report ─────────────────────────────────────────────────────── */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <Text className="mb-3 text-base font-semibold text-gray-900 dark:text-white">
          Damage Report
        </Text>
        <Controller
          control={control}
          name="damage_condition_id"
          render={({ field: { value, onChange } }) => (
            <Select
              label="Damage Condition"
              placeholder="Select damage condition"
              options={damageOptions}
              value={value ?? undefined}
              onChange={onChange}
              error={errors.damage_condition_id?.message}
            />
          )}
        />
      </View>
    </>
  );
}
