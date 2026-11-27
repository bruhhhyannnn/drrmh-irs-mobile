import { useAllEvents, type AppEvent } from '@/hooks';
import { useAuthStore, useOfflineStore } from '@/store';
import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronRight,
  FileText,
  MapPin,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { queue } = useOfflineStore();
  const { data: events, isPending, isFetching, error, refetch } = useAllEvents();
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Header */}
        <View className="bg-brand-700 px-5 py-6">
          <Text className="text-2xl font-bold text-white">
            Hello, {user?.first_name} {user?.last_name}
          </Text>
          <Text className="text-sm text-gray-400">DRRM-H Incident Reporting System</Text>
        </View>

        {/* Offline queue banner */}
        {queue.length > 0 && (
          <View className="mx-4 mt-4 flex-row items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-950">
            <AlertCircle size={18} color="#d97706" />
            <Text className="flex-1 text-sm text-amber-800 dark:text-amber-300">
              {queue.length} report{queue.length > 1 ? 's' : ''} queued — will sync when online
            </Text>
          </View>
        )}

        {/* Report Card */}
        <View className="px-4 py-5">
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/(app)/report')}
            className="overflow-hidden rounded-3xl bg-brand-600"
          >
            {/* Background decoration */}
            <View
              className="absolute -right-8 -top-8 h-40 w-40 rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
            />
            <View
              className="absolute -bottom-10 -right-4 h-52 w-52 rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.04)' }}
            />

            <View className="px-6 py-6">
              {/* Top row */}
              <View className="mb-4 flex-row items-center justify-between">
                <View
                  className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
                  style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
                >
                  <View className="h-2 w-2 rounded-full bg-green-400" />
                  <Text className="text-xs font-semibold text-white">Ready to submit</Text>
                </View>
                <View
                  className="h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
                >
                  <ArrowRight size={18} color="white" />
                </View>
              </View>

              {/* Main content */}
              <Text className="mb-1 text-2xl font-bold text-white">Submit a Report</Text>
              <Text className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>
                Document headcounts, casualties, and damage for the current event.
              </Text>

              {/* Divider */}
              <View className="my-4 h-px" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }} />

              {/* Footer stats */}
              <View className="flex-row gap-5">
                <View className="flex-row items-center gap-1.5">
                  <FileText size={13} color="rgba(255,255,255,0.55)" />
                  <Text className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
                    Headcount
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <AlertCircle size={13} color="rgba(255,255,255,0.55)" />
                  <Text className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
                    Casualties
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <MapPin size={13} color="rgba(255,255,255,0.55)" />
                  <Text className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
                    Damage
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Active Events */}
        <View className="px-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-3xl font-bold text-gray-600 dark:text-gray-400">
              Active Events
            </Text>
            {isFetching && <ActivityIndicator size="small" color="#7f1616" />}
          </View>

          {error && (
            <TouchableOpacity
              onPress={() => refetch()}
              activeOpacity={0.7}
              className="items-center rounded-xl bg-red-50 py-8 dark:bg-red-950"
            >
              <Text className="text-sm text-red-600 dark:text-red-400">{error.message}</Text>
              <Text className="mt-1 text-xs text-red-400 dark:text-red-500">Tap to retry</Text>
            </TouchableOpacity>
          )}

          {isPending && !error && (
            <View className="items-center py-12">
              <ActivityIndicator size="large" color="#7f1616" />
            </View>
          )}

          {!isPending && !error && events?.length === 0 && (
            <View className="items-center rounded-2xl border border-dashed border-gray-300 bg-white py-12 dark:border-gray-700 dark:bg-gray-900">
              <Text className="text-sm text-gray-400 dark:text-gray-500">
                No active events at this time
              </Text>
            </View>
          )}

          <View className="gap-3">
            {events?.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function EventCard({ event }: { event: AppEvent }) {
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const iconColor = isDark ? '#9ca3af' : '#6b7280';

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() =>
        router.push({
          pathname: '/events/[id]',
          params: { id: event.id },
        })
      }
      className="rounded-2xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-800 dark:bg-gray-900"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={2}>
            {event.name}
          </Text>
          {event.location && (
            <View className="mt-1 flex-row items-center gap-1">
              <MapPin size={13} color={iconColor} />
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                {event.location.name}
              </Text>
            </View>
          )}
          {event.started_at && (
            <View className="mt-1 flex-row items-center gap-1">
              <Calendar size={13} color={iconColor} />
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                {format(new Date(event.started_at), 'MMM d, yyyy h:mm a')}
              </Text>
            </View>
          )}
        </View>
        <View className="ml-3 flex-row items-center gap-1">
          <View className="rounded-full bg-green-100 px-2.5 py-0.5 dark:bg-green-900">
            {/* TODO: change depending on the default values */}
            <Text className="text-xs font-medium text-green-700 dark:text-green-300">
              {event.status.name}
            </Text>
          </View>
          <ChevronRight size={16} color={isDark ? '#6b7280' : '#9ca3af'} />
        </View>
      </View>
    </TouchableOpacity>
  );
}
