import React, { useState } from 'react';
import { View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { Body, Card, EmptyView, ErrorView, GuideScreen, Loading, Muted, Notice, RequestBadge, SignInRequired, Title, formatTripDate, styles } from './ui';
import { useGuideResource } from './useGuideResource';

export const GuideRequestsScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation }) => {
  const { isAuthenticated } = useAuth();
  const [page, setPage] = useState(1);
  const { payload, error, loading, reload } = useGuideResource(
    isAuthenticated ? `requests:${page}` : null,
    () => apiService.getMyGuideRequests(page)
  );

  return (
    <GuideScreen navigation={navigation} title="My guide requests" refreshing={loading && !!payload} onRefresh={reload}>
      {!isAuthenticated ? (
        <SignInRequired navigation={navigation} message="Sign in to see your guide requests." />
      ) : loading && !payload ? (
        <Loading />
      ) : !payload ? (
        <ErrorView message={error?.message} onRetry={reload} />
      ) : (
        <>
          {error ? <Notice tone="warning">Could not refresh: {error.message}</Notice> : null}
          {payload.data.length === 0 ? (
            <EmptyView title="No guide requests yet" message="Find a destination and tell us when you are visiting.">
              <Button title="Find a guide" size="medium" onPress={() => navigation.navigate('GuideSearch')} />
            </EmptyView>
          ) : (
            payload.data.map((request) => (
              <Card key={request.id} onPress={() => navigation.navigate('GuideRequestDetail', { requestId: request.id })}>
                <Title>{`${request.destination.name} · ${formatTripDate(request.requestedDate)}`}</Title>
                <RequestBadge status={request.status} label={request.statusLabel} />
                {request.guide ? <Body>Guide: {request.guide.displayName}</Body> : null}
                <Muted>{request.reference}</Muted>
              </Card>
            ))
          )}
          {payload.pagination.totalPages > 1 ? (
            <View style={styles.row}>
              <Button title="Previous" variant="outline" size="small" disabled={page <= 1} onPress={() => setPage((p) => p - 1)} />
              <Muted>{`Page ${page} of ${payload.pagination.totalPages}`}</Muted>
              <Button title="Next" variant="outline" size="small" disabled={!payload.pagination.hasNextPage} onPress={() => setPage((p) => p + 1)} />
            </View>
          ) : null}
        </>
      )}
    </GuideScreen>
  );
};
