import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { apiService } from '../../services/api';
import type { GuideDestinationResult } from '../../types/guide';
import { Card, EmptyView, ErrorView, Field, GuideScreen, Loading, Muted, Notice, Title, styles } from './ui';
import { useGuideResource } from './useGuideResource';

export const GuideSearchScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const [text, setText] = useState<string>((route.params as any)?.query ?? '');
  const [query, setQuery] = useState(text.trim());

  // Search as the user types, without a request per keystroke
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);

  const { payload, error, loading, reload } = useGuideResource(`search:${query}`, () => apiService.searchGuideServices(query));
  const results: GuideDestinationResult[] = payload?.data.results ?? [];

  return (
    <GuideScreen navigation={navigation} title="Local guides" refreshing={loading && !!payload} onRefresh={reload}>
      <Muted>Visiting a new city? We assign a verified guide and tell you once they are confirmed.</Muted>
      <Field
        label="Where are you going?"
        value={text}
        onChangeText={setText}
        placeholder="Try “Jaipur heritage guide”"
        maxLength={100}
        autoCorrect={false}
        returnKeyType="search"
      />
      <View style={styles.row}>
        <Button title="My requests" variant="outline" size="small" onPress={() => navigation.navigate('GuideRequests')} style={styles.flex} />
        <Button title="Guide with Yann" variant="outline" size="small" onPress={() => navigation.navigate('GuideDashboard')} style={styles.flex} />
      </View>

      {error && payload ? <Notice tone="warning">Could not refresh: {error.message}</Notice> : null}

      {loading && !payload ? (
        <Loading />
      ) : error && !payload ? (
        <ErrorView message={error.message} onRetry={reload} />
      ) : results.length === 0 ? (
        query ? (
          <EmptyView title={`No guide destination matches “${query}”`} message="Check the spelling or try a nearby city.">
            <Button title="Show all destinations" size="medium" onPress={() => { setText(''); setQuery(''); }} />
          </EmptyView>
        ) : (
          <EmptyView title="Guide destinations are coming soon" message="We have not opened any destination for guide requests yet." />
        )
      ) : (
        results.map((result) => (
          <Card
            key={result.destination.id}
            onPress={() => navigation.navigate('GuideDestination', { destinationId: result.destination.id })}
          >
            <Title>{result.title}</Title>
            {result.destination.state ? <Muted>{result.destination.state}</Muted> : null}
            <Text style={styles.body} numberOfLines={3}>{result.description}</Text>
            <Text style={[styles.body, { fontWeight: '700' }]}>{result.priceLabel}</Text>
            <Muted>
              {result.guideCount > 0
                ? `${result.guideCount} verified guide${result.guideCount === 1 ? '' : 's'} here`
                : 'We are still adding guides here'}
            </Muted>
          </Card>
        ))
      )}
    </GuideScreen>
  );
};
