import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, logout } from '@store/slices/authSlice';
import { useTheme } from '@config/useTheme';
import { useGetTicketsQuery } from '@api/ticketApi';

const STATUS_COLORS = {
  Resolved: '#22c55e',
  Pending: '#f59e0b',
  Open: '#3b82f6',
  Closed: '#6b7280',
  'In Progress': '#8b5cf6',
};

const PRIORITY_COLORS = {
  Critical: '#dc2626',
  High: '#ef4444',
  Medium: '#f59e0b',
  Low: '#22c55e',
};

const LinemanTicketCard = ({ item, theme }) => {
  const status = String(item.status || '').trim();
  const priority = String(item.priority || '').trim();
  const statusColor = STATUS_COLORS[status] || '#6b7280';
  const priorityColor = PRIORITY_COLORS[priority] || '#6b7280';

  return (
    <View style={[styles.ticketCard, { backgroundColor: theme.colors.card }]}>
      <View style={styles.ticketHeader}>
        <Text style={[styles.ticketId, { color: theme.colors.primary }]}>
          {item.ticket_id}
        </Text>
        <View
          style={[
            styles.priorityBadge,
            { backgroundColor: priorityColor + '20' },
          ]}
        >
          <Text style={[styles.priorityText, { color: priorityColor }]}>
            {priority || 'Normal'}
          </Text>
        </View>
      </View>

      <Text style={[styles.customerName, { color: theme.colors.text }]}>
        {item.customer_name}
      </Text>

      <View style={styles.infoRow}>
        <Icon
          name="alert-circle-outline"
          size={14}
          color={theme.colors.primary}
        />
        <Text
          style={[styles.infoText, { color: theme.colors.textSecondary }]}
          numberOfLines={2}
        >
          {' '}
          {item.issue_description}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Icon name="location-outline" size={14} color={theme.colors.primary} />
        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
          {' '}
          {item.address}
        </Text>
      </View>

      {item.customer_contact_no ? (
        <View style={styles.infoRow}>
          <Icon name="call-outline" size={14} color={theme.colors.primary} />
          <Text
            style={[styles.infoText, { color: theme.colors.textSecondary }]}
          >
            {' '}
            {item.customer_contact_no}
          </Text>
        </View>
      ) : null}

      <View style={styles.ticketFooter}>
        <View
          style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {status || 'Unknown'}
          </Text>
        </View>
        <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
          {item.created_date?.split(' ')[0]}
        </Text>
      </View>

      {item.lineman_comments ? (
        <View
          style={[
            styles.commentBox,
            { backgroundColor: theme.colors.background },
          ]}
        >
          <Text style={[styles.commentLabel, { color: theme.colors.primary }]}>
            Your Notes:
          </Text>
          <Text style={[styles.commentText, { color: theme.colors.text }]}>
            {item.lineman_comments}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const LinemanDashboard = () => {
  const { theme, toggleTheme, isDark } = useTheme();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);

  const { data, isLoading, isFetching, refetch } = useGetTicketsQuery();
  const tickets = data?.data || [];

  const myTickets = tickets.filter(t =>
    ['Open', 'Pending', 'In Progress'].includes(String(t.status || '').trim()),
  );

  const handleLogout = () => dispatch(logout());

  const renderTicket = useCallback(
    ({ item }) => <LinemanTicketCard item={item} theme={theme} />,
    [theme],
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.header, { backgroundColor: '#0f766e' }]}>
        <View>
          <Text style={styles.headerTitle}>Lineman Dashboard</Text>
          <Text style={styles.headerSub}>
            {user?.user_name || user?.user_id || 'Lineman'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={toggleTheme} style={styles.iconBtn}>
            <Icon
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={22}
              color="#fff"
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.iconBtn}>
            <Icon name="log-out-outline" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.summaryBar, { backgroundColor: '#0f766e' + '15' }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: '#0f766e' }]}>
            {myTickets.length}
          </Text>
          <Text
            style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}
          >
            Active Tickets
          </Text>
        </View>
        <View
          style={[styles.divider, { backgroundColor: theme.colors.border }]}
        />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: '#f59e0b' }]}>
            {
              myTickets.filter(t => String(t.priority || '').trim() === 'High')
                .length
            }
          </Text>
          <Text
            style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}
          >
            High Priority
          </Text>
        </View>
        <View
          style={[styles.divider, { backgroundColor: theme.colors.border }]}
        />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: '#8b5cf6' }]}>
            {
              myTickets.filter(
                t => String(t.status || '').trim() === 'In Progress',
              ).length
            }
          </Text>
          <Text
            style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}
          >
            In Progress
          </Text>
        </View>
      </View>

      <FlatList
        data={myTickets}
        keyExtractor={item => String(item.id || item.ticket_id)}
        renderItem={renderTicket}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={refetch}
            tintColor="#0f766e"
          />
        }
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              My Assigned Tickets ({myTickets.length})
            </Text>
            {isLoading && (
              <ActivityIndicator
                size="large"
                color="#0f766e"
                style={{ marginTop: 40 }}
              />
            )}
          </>
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <Icon
                name="checkmark-done-circle-outline"
                size={56}
                color="#22c55e"
              />
              <Text style={[styles.emptyText, { color: theme.colors.text }]}>
                All caught up!
              </Text>
              <Text
                style={[
                  styles.emptySubText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                No active tickets assigned
              </Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  headerActions: { flexDirection: 'row' },
  iconBtn: { padding: 8, marginLeft: 4 },
  summaryBar: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 20,
    justifyContent: 'space-around',
  },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontSize: 22, fontWeight: '700' },
  summaryLabel: { fontSize: 11, marginTop: 2, textAlign: 'center' },
  divider: { width: 1, marginHorizontal: 8 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginBottom: 8,
    marginTop: 12,
  },
  listContent: { paddingBottom: 30 },
  ticketCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 14,
    padding: 14,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  ticketId: { fontSize: 13, fontWeight: '700' },
  customerName: { fontSize: 15, fontWeight: '600', marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  infoText: { fontSize: 13, flex: 1, lineHeight: 18 },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 12, fontWeight: '600' },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  priorityText: { fontSize: 11, fontWeight: '600' },
  dateText: { fontSize: 11 },
  commentBox: { marginTop: 8, borderRadius: 8, padding: 8 },
  commentLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  commentText: { fontSize: 13 },
  emptyWrap: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  emptySubText: { fontSize: 14, marginTop: 6 },
});

export default LinemanDashboard;
