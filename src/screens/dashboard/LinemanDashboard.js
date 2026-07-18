import { useCallback, useMemo, useState } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/Ionicons";
import { useSelector, useDispatch } from "react-redux";
import { selectCurrentUser, logout } from "@store/slices/authSlice";
import { useTheme } from "@config/useTheme";
import { useGetTicketsQuery } from "@api/ticketApi";

const DASHBOARD_HEADER_COLOR = "#0B0F14";

const STATUS_COLORS = {
  Resolved: "#16a34a",
  Pending: "#d97706",
  Open: "#2563eb",
  Closed: "#64748b",
  "In Progress": "#7c3aed",
  "On Hold": "#ef4444",
};

const PRIORITY_COLORS = {
  Critical: "#b91c1c",
  High: "#dc2626",
  Medium: "#d97706",
  Low: "#16a34a",
};

const STATUS_OPTIONS = [
  "All",
  "Open",
  "Pending",
  "In Progress",
  "On Hold",
  "Resolved",
  "Closed",
];

const normalize = (value) => String(value || "").trim();

const getStatusColor = (status) =>
  STATUS_COLORS[normalize(status)] || "#64748b";

const getPriorityColor = (priority) =>
  PRIORITY_COLORS[normalize(priority)] || "#64748b";

const getApiUserId = (user) => user?.id ?? user?.user_id;

const getDisplayName = (user) =>
  user?.real_name || user?.user_name || user?.user_id || "Lineman";

const getIssueLabel = (ticket) =>
  normalize(
    ticket.Service ||
      ticket.service ||
      ticket.issue_type ||
      ticket.complaint_type ||
      ticket.problem_type ||
      ticket.issue_description,
  ) || "Other";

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

const PanelCard = ({ title, icon, iconColor, theme, children }) => (
  <View
    style={[
      styles.panelCard,
      {
        backgroundColor: theme.colors.card || theme.colors.surface,
        borderColor: theme.colors.border,
      },
    ]}
  >
    <View style={styles.panelTitleRow}>
      <Icon name={icon} size={16} color={iconColor} />
      <Text style={[styles.panelTitle, { color: theme.colors.text }]}>
        {title}
      </Text>
    </View>
    {children}
  </View>
);

const StatusStrip = ({ statusCounts, total, theme }) => {
  const items = STATUS_OPTIONS.filter((status) => status !== "All")
    .map((status) => ({
      label: status,
      value: statusCounts[status] || 0,
      color: getStatusColor(status),
    }))
    .filter((item) => item.value > 0);

  if (!items.length) {
    items.push({ label: "No Data", value: 1, color: "#cbd5e1" });
  }

  return (
    <PanelCard
      title="Ticket Status"
      icon="pie-chart-outline"
      iconColor="#2563eb"
      theme={theme}
    >
      <View style={styles.segmentTrack}>
        {items.map((item) => (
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
        {items.map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text
              style={[
                styles.legendLabel,
                { color: theme.colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            <Text style={[styles.legendValue, { color: theme.colors.text }]}>
              {item.label === "No Data" ? 0 : item.value}
            </Text>
          </View>
        ))}
      </View>
      <Text
        style={[styles.panelFootnote, { color: theme.colors.textSecondary }]}
      >
        Total assigned tickets: {total}
      </Text>
    </PanelCard>
  );
};

const PriorityPanel = ({ priorityCounts, total, theme }) => {
  const priorities = ["Critical", "High", "Medium", "Low"].map((priority) => ({
    label: priority,
    value: priorityCounts[priority] || 0,
    color: getPriorityColor(priority),
  }));

  return (
    <PanelCard
      title="Priority Workload"
      icon="alert-circle-outline"
      iconColor="#dc2626"
      theme={theme}
    >
      {priorities.map((item) => {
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
                {item.value} - {percent}%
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
    </PanelCard>
  );
};

const ServicePanel = ({ tickets, theme }) => {
  const topServices = useMemo(() => {
    const counts = tickets.reduce((acc, ticket) => {
      const label = getIssueLabel(ticket);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 4);
  }, [tickets]);

  return (
    <PanelCard
      title="Common Issues"
      icon="bar-chart-outline"
      iconColor="#0ea5e9"
      theme={theme}
    >
      {(topServices.length
        ? topServices
        : [{ label: "No Data", value: 0 }]
      ).map((item) => (
        <View key={item.label} style={styles.issueRow}>
          <Text
            style={[styles.issueLabel, { color: theme.colors.text }]}
            numberOfLines={1}
          >
            {item.label}
          </Text>
          <View style={styles.issueCountWrap}>
            <Text style={[styles.issueCount, { color: theme.colors.primary }]}>
              {item.value}
            </Text>
          </View>
        </View>
      ))}
    </PanelCard>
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
        { color: active ? "#fff" : theme.colors.text },
      ]}
    >
      {label}
    </Text>
    <View
      style={[
        styles.filterCountWrap,
        { backgroundColor: active ? "rgba(255,255,255,0.22)" : `${color}18` },
      ]}
    >
      <Text style={[styles.filterCount, { color: active ? "#fff" : color }]}>
        {count}
      </Text>
    </View>
  </TouchableOpacity>
);

const LinemanTicketCard = ({ item, theme }) => {
  const status = normalize(item.status);
  const priority = normalize(item.priority) || "Medium";
  const statusColor = getStatusColor(status);
  const priorityColor = getPriorityColor(priority);
  const createdDate = item.created_date?.split(" ")[0] || "No date";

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
              {item.ticket_id || `#${item.id || "-"}`}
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
              {status || "Unknown"}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.customerName, { color: theme.colors.text }]}
          numberOfLines={1}
        >
          {item.customer_name || "Unnamed customer"}
        </Text>

        <Text
          style={[styles.issueText, { color: theme.colors.textSecondary }]}
          numberOfLines={2}
        >
          {item.issue_description || "No issue description"}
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
              {item.address || item.location || "No address"}
            </Text>
          </View>
          <View style={styles.metaItemRight}>
            <Icon name="flag-outline" size={14} color={priorityColor} />
            <Text style={[styles.ticketPriorityText, { color: priorityColor }]}>
              {priority}
            </Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Icon
              name="construct-outline"
              size={14}
              color={theme.colors.textSecondary}
            />
            <Text
              style={[styles.metaText, { color: theme.colors.textSecondary }]}
              numberOfLines={1}
            >
              {getIssueLabel(item)}
            </Text>
          </View>
          {item.customer_contact_no ? (
            <View style={styles.metaItemRight}>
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
                numberOfLines={1}
              >
                {item.customer_contact_no}
              </Text>
            </View>
          ) : null}
        </View>

        {item.lineman_comments ? (
          <View
            style={[
              styles.noteBox,
              { backgroundColor: `${theme.colors.primary}10` },
            ]}
          >
            <Text style={[styles.noteLabel, { color: theme.colors.primary }]}>
              Notes
            </Text>
            <Text style={[styles.noteText, { color: theme.colors.text }]}>
              {item.lineman_comments}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const LinemanDashboard = () => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);

  const [filterStatus, setFilterStatus] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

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

  const priorityCounts = useMemo(
    () =>
      tickets.reduce((acc, ticket) => {
        const priority = normalize(ticket.priority) || "Medium";
        acc[priority] = (acc[priority] || 0) + 1;
        return acc;
      }, {}),
    [tickets],
  );

  const stats = useMemo(() => {
    const open = statusCounts.Open || 0;
    const pending = statusCounts.Pending || 0;
    const inProgress = statusCounts["In Progress"] || 0;
    const resolved = statusCounts.Resolved || 0;
    const highPriority = tickets.filter((ticket) =>
      ["High", "Critical"].includes(normalize(ticket.priority)),
    ).length;

    return {
      total: tickets.length,
      active: open + pending + inProgress,
      resolved,
      highPriority,
    };
  }, [statusCounts, tickets]);

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const statusMatch =
        filterStatus === "All" || normalize(ticket.status) === filterStatus;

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
        ticket.location,
        ticket.Service,
        ticket.customer_contact_no,
      ]
        .map((value) => String(value || "").toLowerCase())
        .some((value) => value.includes(query));
    });
  }, [filterStatus, searchQuery, tickets]);

  const handleLogout = () => dispatch(logout());

  const renderTicket = useCallback(
    ({ item }) => <LinemanTicketCard item={item} theme={theme} />,
    [theme],
  );

  const renderHero = () => (
    <View style={[styles.hero, { backgroundColor: DASHBOARD_HEADER_COLOR }]}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroTitleWrap}>
          <Text style={styles.kicker}>Bali Field Operations</Text>
          <Text style={styles.heroTitle}>Lineman Dashboard</Text>
          <Text style={styles.heroSub}>
            {getDisplayName(user)} - {stats.active} tickets need attention
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleLogout}
          style={styles.heroIconBtn}
          activeOpacity={0.82}
        >
          <Icon name="log-out-outline" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      <View style={styles.heroMetricRow}>
        <View>
          <Text style={styles.heroMetricValue}>{stats.total}</Text>
          <Text style={styles.heroMetricLabel}>Assigned</Text>
        </View>
        <View style={styles.heroDivider} />
        <View>
          <Text style={styles.heroMetricValue}>{stats.active}</Text>
          <Text style={styles.heroMetricLabel}>Need Action</Text>
        </View>
      </View>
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

      <View style={styles.analyticsWrap}>
        <StatusStrip
          statusCounts={statusCounts}
          total={stats.total}
          theme={theme}
        />
        <PriorityPanel
          priorityCounts={priorityCounts}
          total={stats.total}
          theme={theme}
        />
        <ServicePanel tickets={tickets} theme={theme} />
      </View>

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
            onPress={() => setSearchQuery("")}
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
        keyExtractor={(item) => item}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <FilterPill
            label={item}
            count={statusCounts[item] || 0}
            active={filterStatus === item}
            color={item === "All" ? theme.colors.primary : getStatusColor(item)}
            theme={theme}
            onPress={() => setFilterStatus(item)}
          />
        )}
      />

      <View style={styles.sectionRow}>
        <View>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Assigned Tickets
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
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: DASHBOARD_HEADER_COLOR }]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={DASHBOARD_HEADER_COLOR}
        hidden={false}
      />
      {renderHero()}
      <FlatList
        style={{ backgroundColor: theme.colors.background }}
        data={filteredTickets}
        keyExtractor={(item) => String(item.id || item.ticket_id)}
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
    width: "100%",
    alignSelf: "stretch",
    minHeight: 178,
    paddingTop: 18,
    paddingHorizontal: 22,
    paddingBottom: 18,
    overflow: "hidden",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroTitleWrap: { flex: 1, flexShrink: 1, paddingRight: 12 },
  kicker: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  heroTitle: {
    color: "#fff",
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "800",
    marginTop: 6,
  },
  heroSub: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 5,
  },
  heroIconBtn: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  heroMetricRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
  },
  heroMetricValue: { color: "#fff", fontSize: 22, fontWeight: "800" },
  heroMetricLabel: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
    lineHeight: 13,
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.22)",
    marginHorizontal: 22,
  },
  summaryGrid: {
    flexDirection: "row",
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: { fontSize: 12, fontWeight: "700", marginTop: 10 },
  statHelper: { fontSize: 10, marginTop: 2 },
  analyticsWrap: {
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 12,
  },
  panelCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
    elevation: 2,
  },
  panelTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    marginBottom: 12,
  },
  panelTitle: {
    fontSize: 13,
    fontWeight: "800",
    marginLeft: 7,
  },
  segmentTrack: {
    height: 22,
    borderRadius: 8,
    overflow: "hidden",
    flexDirection: "row",
    backgroundColor: "#e5e7eb",
  },
  segmentPart: { minWidth: 4 },
  legendGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  legendItem: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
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
    fontWeight: "800",
    marginLeft: 6,
  },
  panelFootnote: {
    fontSize: 11,
    marginTop: 10,
  },
  priorityRow: {
    marginBottom: 12,
  },
  priorityLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  priorityName: {
    fontSize: 12,
    fontWeight: "800",
  },
  priorityCount: {
    fontSize: 11,
    fontWeight: "700",
  },
  priorityTrack: {
    height: 9,
    borderRadius: 8,
    overflow: "hidden",
  },
  priorityFill: {
    height: "100%",
    borderRadius: 8,
  },
  issueRow: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  issueLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    paddingRight: 10,
  },
  issueCountWrap: {
    minWidth: 30,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f1f5f9",
  },
  issueCount: { fontSize: 12, fontWeight: "800" },
  searchWrap: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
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
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 7,
    marginRight: 8,
  },
  filterLabel: { fontSize: 13, fontWeight: "700" },
  filterCountWrap: {
    minWidth: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  filterCount: { fontSize: 11, fontWeight: "800" },
  sectionRow: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  sectionSub: { fontSize: 12, marginTop: 2 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  ticketCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
    elevation: 2,
  },
  priorityRail: { width: 4 },
  ticketContent: { flex: 1, padding: 13 },
  ticketTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  ticketIdentity: { flex: 1 },
  ticketId: { fontSize: 13, fontWeight: "800" },
  dateText: { fontSize: 11, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: "800" },
  customerName: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 10,
  },
  issueText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 5,
  },
  metaGrid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    gap: 12,
  },
  metaItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  metaItemRight: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    flex: 1,
    fontSize: 12,
    marginLeft: 5,
  },
  ticketPriorityText: {
    fontSize: 12,
    fontWeight: "800",
    marginLeft: 5,
  },
  contactText: {
    maxWidth: 118,
    fontSize: 12,
    marginLeft: 5,
  },
  noteBox: {
    marginTop: 10,
    borderRadius: 8,
    padding: 10,
  },
  noteLabel: { fontSize: 11, fontWeight: "800", marginBottom: 3 },
  noteText: { fontSize: 12, lineHeight: 17 },
  emptyWrap: {
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 54,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { fontSize: 16, fontWeight: "800", marginTop: 14 },
  emptySubText: {
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
});

export default LinemanDashboard;
