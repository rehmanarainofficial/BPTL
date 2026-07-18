import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, logout } from '@store/slices/authSlice';
import { useTheme } from '@config/useTheme';
import { useGetTicketsQuery } from '@api/ticketApi';

const STATUS_COLORS = {
  Resolved: '#16a34a',
  Pending: '#d97706',
  Open: '#2563eb',
  Closed: '#64748b',
  'In Progress': '#7c3aed',
  'On Hold': '#ef4444',
};

const PRIORITY_COLORS = {
  Critical: '#b91c1c',
  High: '#dc2626',
  Medium: '#d97706',
  Low: '#16a34a',
};

const STATUS_OPTIONS = [
  'All',
  'Open',
  'Pending',
  'In Progress',
  'On Hold',
  'Resolved',
  'Closed',
];

const ADMIN_HEADER_COLOR = '#0B0F14';

const normalize = value => String(value || '').trim();

const getStatusColor = status => STATUS_COLORS[normalize(status)] || '#64748b';

const getPriorityColor = priority =>
  PRIORITY_COLORS[normalize(priority)] || '#64748b';

const getApiUserId = user => user?.id ?? user?.user_id;

const getIssueLabel = ticket =>
  normalize(
    ticket.issue_type ||
      ticket.complaint_type ||
      ticket.problem_type ||
      ticket.category ||
      ticket.issue_description,
  ) || 'Other';

const getTopItems = (items, limit = 6) =>
  Object.entries(items)
    .map(([label, value]) => ({ label, value }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);

const StatCard = ({ label, value, icon, color, helper, theme }) => (
  <View
    style={[
      styles.statCard,
      {
        backgroundColor: theme.colors.card || theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <View style={styles.statTopRow}>
      <View style={[styles.statIconWrap, { backgroundColor: `${color}18` }]}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <Text style={[styles.statValue, { color: theme.colors.text }]}>
        {value}
      </Text>
    </View>
    <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
      {label}
    </Text>
    <Text style={[styles.statHelper, { color: theme.colors.textSecondary }]}>
      {helper}
    </Text>
  </View>
);

const ChartCard = ({ title, icon, iconColor, theme, children }) => (
  <View
    style={[
      styles.chartCard,
      {
        backgroundColor: theme.colors.card || theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <View style={styles.chartTitleRow}>
      <Icon name={icon} size={16} color={iconColor} />
      <Text style={[styles.chartTitle, { color: theme.colors.text }]}>
        {title}
      </Text>
    </View>
    {children}
  </View>
);

const LegendItem = ({ color, label, value, theme }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text
      style={[styles.legendLabel, { color: theme.colors.textSecondary }]}
      numberOfLines={1}
    >
      {label}
    </Text>
    <Text style={[styles.legendValue, { color: theme.colors.text }]}>
      {value}
    </Text>
  </View>
);

const StatusDistributionChart = ({ data, total, theme }) => {
  const chartItems = STATUS_OPTIONS.filter(status => status !== 'All')
    .map(status => ({
      label: status,
      value: data[status] || 0,
      color: getStatusColor(status),
    }))
    .filter(item => item.value > 0);

  if (!chartItems.length) {
    chartItems.push({ label: 'No Data', value: 1, color: '#cbd5e1' });
  }

  return (
    <ChartCard
      title="Status Distribution"
      icon="pie-chart-outline"
      iconColor="#2563eb"
      theme={theme}
    >
      <View style={styles.segmentTrack}>
        {chartItems.map(item => (
          <View
            key={item.label}
            style={[
              styles.segmentPart,
              {
                flex: Math.max(item.value, 1),
                backgroundColor: item.color,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.legendGrid}>
        {chartItems.map(item => (
          <LegendItem
            key={item.label}
            color={item.color}
            label={item.label}
            value={item.label === 'No Data' ? 0 : item.value}
            theme={theme}
          />
        ))}
      </View>
      <Text
        style={[styles.chartFootnote, { color: theme.colors.textSecondary }]}
      >
        Total complaints: {total}
      </Text>
    </ChartCard>
  );
};

const ComplaintBreakupChart = ({ items, theme }) => {
  const maxValue = Math.max(...items.map(item => item.value), 1);
  const colors = [
    '#8b5cf6',
    '#84cc16',
    '#ef4444',
    '#ec4899',
    '#06b6d4',
    '#f59e0b',
  ];

  return (
    <ChartCard
      title="Complaints Breakup"
      icon="bar-chart-outline"
      iconColor="#0ea5e9"
      theme={theme}
    >
      <View style={styles.barChart}>
        {(items.length ? items : [{ label: 'No Data', value: 0 }]).map(
          (item, index) => (
            <View key={`${item.label}-${index}`} style={styles.barItem}>
              <Text style={[styles.barValue, { color: theme.colors.text }]}>
                {item.value}
              </Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${Math.max((item.value / maxValue) * 100, 5)}%`,
                      backgroundColor: colors[index % colors.length],
                    },
                  ]}
                />
              </View>
              <Text
                style={[styles.barLabel, { color: theme.colors.textSecondary }]}
                numberOfLines={2}
              >
                {item.label}
              </Text>
            </View>
          ),
        )}
      </View>
    </ChartCard>
  );
};

const PriorityBreakdownChart = ({ data, total, theme }) => {
  const priorities = ['Critical', 'High', 'Medium', 'Low'].map(priority => ({
    label: priority,
    value: data[priority] || 0,
    color: getPriorityColor(priority),
  }));

  return (
    <ChartCard
      title="Priority Breakdown"
      icon="alert-circle-outline"
      iconColor="#ef4444"
      theme={theme}
    >
      {priorities.map(item => {
        const percent = total ? Math.round((item.value / total) * 100) : 0;
        return (
          <View key={item.label} style={styles.priorityRow}>
            <View style={styles.priorityLabelRow}>
              <Text style={[styles.priorityName, { color: theme.colors.text }]}>
                {item.label}
              </Text>
              <Text
                style={[
                  styles.priorityCount,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {item.value} · {percent}%
              </Text>
            </View>
            <View
              style={[
                styles.priorityTrack,
                { backgroundColor: `${item.color}18` },
              ]}
            >
              <View
                style={[
                  styles.priorityFill,
                  {
                    width: `${Math.max(percent, item.value ? 6 : 0)}%`,
                    backgroundColor: item.color,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </ChartCard>
  );
};

const QuickOverviewCard = ({ stats, priorityCounts, statusCounts, theme }) => {
  const completionRate = stats.total
    ? Math.round((stats.resolved / stats.total) * 100)
    : 0;

  return (
    <ChartCard
      title="Quick Overview"
      icon="analytics-outline"
      iconColor="#16a34a"
      theme={theme}
    >
      <View style={styles.overviewGrid}>
        <View style={styles.overviewItem}>
          <Text style={[styles.overviewValue, { color: '#991b1b' }]}>
            {priorityCounts.Critical || 0}
          </Text>
          <Text
            style={[
              styles.overviewLabel,
              { color: theme.colors.textSecondary },
            ]}
          >
            Critical
          </Text>
        </View>
        <View style={styles.overviewItem}>
          <Text style={[styles.overviewValue, { color: '#dc2626' }]}>
            {priorityCounts.High || 0}
          </Text>
          <Text
            style={[
              styles.overviewLabel,
              { color: theme.colors.textSecondary },
            ]}
          >
            High
          </Text>
        </View>
        <View style={styles.overviewItem}>
          <Text style={[styles.overviewValue, { color: '#f59e0b' }]}>
            {priorityCounts.Medium || 0}
          </Text>
          <Text
            style={[
              styles.overviewLabel,
              { color: theme.colors.textSecondary },
            ]}
          >
            Medium
          </Text>
        </View>
        <View style={styles.overviewItem}>
          <Text style={[styles.overviewValue, { color: '#16a34a' }]}>
            {priorityCounts.Low || 0}
          </Text>
          <Text
            style={[
              styles.overviewLabel,
              { color: theme.colors.textSecondary },
            ]}
          >
            Low
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.completionBox,
          { backgroundColor: `${ADMIN_HEADER_COLOR}10` },
        ]}
      >
        <Text style={[styles.completionText, { color: theme.colors.text }]}>
          Completion Rate: {completionRate}%
        </Text>
        <Text
          style={[styles.completionSub, { color: theme.colors.textSecondary }]}
        >
          On hold: {statusCounts['On Hold'] || 0} tickets
        </Text>
      </View>
    </ChartCard>
  );
};

const FilterPill = ({ label, count, active, color, theme, onPress }) => (
  <TouchableOpacity
    activeOpacity={0.82}
    onPress={onPress}
    style={[
      styles.filterPill,
      {
        backgroundColor: active
          ? color
          : theme.colors.card || theme.colors.surface,
        borderColor: active ? color : theme.colors.border,
      },
    ]}
  >
    <Text
      style={[
        styles.filterLabel,
        { color: active ? '#fff' : theme.colors.text },
      ]}
    >
      {label}
    </Text>
    <View
      style={[
        styles.filterCountWrap,
        { backgroundColor: active ? 'rgba(255,255,255,0.22)' : `${color}18` },
      ]}
    >
      <Text style={[styles.filterCount, { color: active ? '#fff' : color }]}>
        {count}
      </Text>
    </View>
  </TouchableOpacity>
);

const TicketCard = ({ item, theme }) => {
  const status = normalize(item.status);
  const priority = normalize(item.priority);
  const statusColor = getStatusColor(status);
  const priorityColor = getPriorityColor(priority);
  const createdDate = item.created_date?.split(' ')[0] || 'No date';

  return (
    <View
      style={[
        styles.ticketCard,
        {
          backgroundColor: theme.colors.card || theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={[styles.priorityRail, { backgroundColor: priorityColor }]} />
      <View style={styles.ticketContent}>
        <View style={styles.ticketTopRow}>
          <View style={styles.ticketIdentity}>
            <Text style={[styles.ticketId, { color: theme.colors.primary }]}>
              {item.ticket_id || `#${item.id || '-'}`}
            </Text>
            <Text
              style={[styles.dateText, { color: theme.colors.textSecondary }]}
            >
              {createdDate}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${statusColor}18` },
            ]}
          >
            <Text style={[styles.statusText, { color: statusColor }]}>
              {status || 'Unknown'}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.customerName, { color: theme.colors.text }]}
          numberOfLines={1}
        >
          {item.customer_name || 'Unnamed customer'}
        </Text>

        <Text
          style={[styles.issueText, { color: theme.colors.textSecondary }]}
          numberOfLines={2}
        >
          {item.issue_description || 'No issue description'}
        </Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Icon
              name="location-outline"
              size={14}
              color={theme.colors.textSecondary}
            />
            <Text
              style={[styles.metaText, { color: theme.colors.textSecondary }]}
              numberOfLines={1}
            >
              {item.address || 'No address'}
            </Text>
          </View>
          <View style={styles.metaItemRight}>
            <Icon name="flag-outline" size={14} color={priorityColor} />
            <Text style={[styles.priorityText, { color: priorityColor }]}>
              {priority || 'Normal'}
            </Text>
          </View>
        </View>

        {item.customer_contact_no ? (
          <View style={styles.contactRow}>
            <Icon
              name="call-outline"
              size={13}
              color={theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.contactText,
                { color: theme.colors.textSecondary },
              ]}
            >
              {item.customer_contact_no}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const AdminDashboard = () => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isFetching, refetch } = useGetTicketsQuery({
    user_id: getApiUserId(user),
    role_id: user?.role_id,
  });
  const tickets = data?.data || [];

  const statusCounts = useMemo(
    () =>
      tickets.reduce(
        (acc, ticket) => {
          const status = normalize(ticket.status);
          acc.All += 1;
          if (status) {
            acc[status] = (acc[status] || 0) + 1;
          }
          return acc;
        },
        { All: 0 },
      ),
    [tickets],
  );

  const stats = useMemo(() => {
    const open = statusCounts.Open || 0;
    const pending = statusCounts.Pending || 0;
    const inProgress = statusCounts['In Progress'] || 0;
    const resolved = statusCounts.Resolved || 0;
    const highPriority = tickets.filter(ticket =>
      ['High', 'Critical'].includes(normalize(ticket.priority)),
    ).length;

    return {
      total: tickets.length,
      active: open + pending + inProgress,
      resolved,
      highPriority,
    };
  }, [statusCounts, tickets]);

  const priorityCounts = useMemo(
    () =>
      tickets.reduce((acc, ticket) => {
        const priority = normalize(ticket.priority) || 'Medium';
        acc[priority] = (acc[priority] || 0) + 1;
        return acc;
      }, {}),
    [tickets],
  );

  const complaintBreakup = useMemo(() => {
    const counts = tickets.reduce((acc, ticket) => {
      const label = getIssueLabel(ticket);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    return getTopItems(counts, 6);
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tickets.filter(ticket => {
      const statusMatch =
        filterStatus === 'All' || normalize(ticket.status) === filterStatus;

      if (!statusMatch) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [
        ticket.ticket_id,
        ticket.customer_name,
        ticket.issue_description,
        ticket.address,
        ticket.customer_contact_no,
      ]
        .map(value => String(value || '').toLowerCase())
        .some(value => value.includes(query));
    });
  }, [filterStatus, searchQuery, tickets]);

  const handleLogout = () => dispatch(logout());

  const renderTicket = useCallback(
    ({ item }) => <TicketCard item={item} theme={theme} />,
    [theme],
  );

  const renderHero = () => (
    <View style={[styles.hero, { backgroundColor: ADMIN_HEADER_COLOR }]}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroTitleWrap}>
          <Text style={styles.kicker}>Bali Ticket Control</Text>
          <Text style={styles.heroTitle}>Admin Dashboard</Text>
          <Text style={styles.heroSub}>
            {user?.real_name || user?.user_name || user?.user_id || 'Admin'} ·
            Live complaints
          </Text>
        </View>
        <View style={styles.heroActions}>
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.heroIconBtn}
            activeOpacity={0.82}
          >
            <Icon name="log-out-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.heroMetricRow}>
        <View>
          <Text style={styles.heroMetricValue}>{stats.total}</Text>
          <Text style={styles.heroMetricLabel}>Total Tickets</Text>
        </View>
        <View style={styles.heroDivider} />
        <View>
          <Text style={styles.heroMetricValue}>{stats.active}</Text>
          <Text style={styles.heroMetricLabel}>Need Attention</Text>
        </View>
      </View>
    </View>
  );

  const renderAnalytics = () => (
    <View style={styles.analyticsWrap}>
      <StatusDistributionChart
        data={statusCounts}
        total={stats.total}
        theme={theme}
      />
      <ComplaintBreakupChart items={complaintBreakup} theme={theme} />
      <PriorityBreakdownChart
        data={priorityCounts}
        total={stats.total}
        theme={theme}
      />
      <QuickOverviewCard
        stats={stats}
        priorityCounts={priorityCounts}
        statusCounts={statusCounts}
        theme={theme}
      />
    </View>
  );

  const renderHeader = () => (
    <>
      <View style={styles.summaryGrid}>
        <StatCard
          label="Active"
          value={stats.active}
          helper="Open + pending"
          icon="pulse-outline"
          color="#2563eb"
          theme={theme}
        />
        <StatCard
          label="Priority"
          value={stats.highPriority}
          helper="High / critical"
          icon="flame-outline"
          color="#dc2626"
          theme={theme}
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          helper="Completed"
          icon="checkmark-done-outline"
          color="#16a34a"
          theme={theme}
        />
      </View>

      {renderAnalytics()}

      <View
        style={[
          styles.searchWrap,
          {
            backgroundColor: theme.colors.card || theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Icon
          name="search-outline"
          size={18}
          color={theme.colors.textSecondary}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search ticket, customer, address"
          placeholderTextColor={theme.colors.textSecondary}
          style={[styles.searchInput, { color: theme.colors.text }]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            style={styles.clearBtn}
          >
            <Icon
              name="close-circle"
              size={18}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={STATUS_OPTIONS}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <FilterPill
            label={item}
            count={statusCounts[item] || 0}
            active={filterStatus === item}
            color={item === 'All' ? theme.colors.primary : getStatusColor(item)}
            theme={theme}
            onPress={() => setFilterStatus(item)}
          />
        )}
      />

      <View style={styles.sectionRow}>
        <View>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Tickets
          </Text>
          <Text
            style={[styles.sectionSub, { color: theme.colors.textSecondary }]}
          >
            Showing {filteredTickets.length} of {tickets.length}
          </Text>
        </View>
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <TouchableOpacity
            onPress={refetch}
            style={styles.refreshBtn}
            activeOpacity={0.82}
          >
            <Icon
              name="refresh-outline"
              size={18}
              color={theme.colors.primary}
            />
          </TouchableOpacity>
        )}
      </View>
    </>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: ADMIN_HEADER_COLOR }]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={ADMIN_HEADER_COLOR}
        hidden={false}
      />
      {renderHero()}
      <FlatList
        style={{ backgroundColor: theme.colors.background }}
        data={filteredTickets}
        keyExtractor={item => String(item.id || item.ticket_id)}
        renderItem={renderTicket}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={refetch}
            tintColor={theme.colors.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyWrap}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: `${theme.colors.primary}16` },
                ]}
              >
                <Icon
                  name="file-tray-outline"
                  size={34}
                  color={theme.colors.primary}
                />
              </View>
              <Text style={[styles.emptyText, { color: theme.colors.text }]}>
                No tickets found
              </Text>
              <Text
                style={[
                  styles.emptySubText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Try another status filter or search term.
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
  listContent: { paddingBottom: 32 },
  hero: {
    width: '100%',
    alignSelf: 'stretch',
    marginHorizontal: 0,
    marginTop: 0,
    borderRadius: 0,
    minHeight: 178,
    paddingTop: 18,
    paddingHorizontal: 22,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroTitleWrap: { flex: 1, flexShrink: 1, paddingRight: 12 },
  kicker: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#fff',
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '800',
    marginTop: 6,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 5,
  },
  heroActions: {
    width: 36,
    flexShrink: 0,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  heroIconBtn: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  heroMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
  },
  heroMetricValue: { color: '#fff', fontSize: 22, fontWeight: '800' },
  heroMetricLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    lineHeight: 13,
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 34,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginHorizontal: 22,
  },
  summaryGrid: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginTop: 14,
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    padding: 11,
    minHeight: 98,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '700', marginTop: 10 },
  statHelper: { fontSize: 10, marginTop: 2 },
  analyticsWrap: {
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 12,
  },
  chartCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
    elevation: 2,
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  segmentTrack: {
    height: 22,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: '#e5e7eb',
  },
  segmentPart: {
    minWidth: 4,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  legendItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    marginRight: 6,
  },
  legendLabel: {
    flex: 1,
    fontSize: 11,
  },
  legendValue: {
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 6,
  },
  chartFootnote: {
    fontSize: 11,
    marginTop: 10,
  },
  barChart: {
    height: 172,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  barItem: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    marginHorizontal: 2,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '800',
    height: 16,
  },
  barTrack: {
    flex: 1,
    width: 20,
    borderRadius: 7,
    justifyContent: 'flex-end',
    backgroundColor: '#f1f5f9',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barLabel: {
    fontSize: 9,
    lineHeight: 11,
    minHeight: 24,
    marginTop: 6,
    textAlign: 'center',
  },
  priorityRow: {
    marginBottom: 12,
  },
  priorityLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  priorityName: {
    fontSize: 12,
    fontWeight: '800',
  },
  priorityCount: {
    fontSize: 11,
    fontWeight: '700',
  },
  priorityTrack: {
    height: 9,
    borderRadius: 8,
    overflow: 'hidden',
  },
  priorityFill: {
    height: '100%',
    borderRadius: 8,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  overviewItem: {
    width: '50%',
    marginBottom: 12,
  },
  overviewValue: {
    fontSize: 25,
    fontWeight: '900',
  },
  overviewLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  completionBox: {
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  completionText: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  completionSub: {
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },
  searchWrap: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  clearBtn: { padding: 4 },
  filterList: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  filterPill: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 7,
    marginRight: 8,
  },
  filterLabel: { fontSize: 13, fontWeight: '700' },
  filterCountWrap: {
    minWidth: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  filterCount: { fontSize: 11, fontWeight: '800' },
  sectionRow: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  sectionSub: { fontSize: 12, marginTop: 2 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
    elevation: 2,
  },
  priorityRail: { width: 4 },
  ticketContent: { flex: 1, padding: 13 },
  ticketTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  ticketIdentity: { flex: 1 },
  ticketId: { fontSize: 13, fontWeight: '800' },
  dateText: { fontSize: 11, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  issueText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 5,
  },
  metaGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 12,
  },
  metaItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  metaItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    flex: 1,
    fontSize: 12,
    marginLeft: 5,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 5,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  contactText: {
    fontSize: 12,
    marginLeft: 5,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 54,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { fontSize: 16, fontWeight: '800', marginTop: 14 },
  emptySubText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});

export default AdminDashboard;
