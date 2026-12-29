import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { workflowLink } from '@/components/workflowmaster/masterApi';

const groups = [
  ['Agents', [['Agent Control Center', '/AgentControlCenter'], ['Conversation Core', '/Settings?tab=conversation'], ['Workflow Master', workflowLink()]]],
  ['Publishing', [['Publishing Calendar', '/PublishingCalendar'], ['Distribution Dashboard', '/DistributionDashboard']]],
  ['Marketing', [['Blog Manager', '/BlogManager'], ['CRM', '/CRM']]],
];

export default function OperationsToolsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Open a tool<ChevronDown className="ml-2 h-4 w-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {groups.map(([label, links], index) => (
          <React.Fragment key={label}>
            {index > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel className="text-xs text-muted-foreground">{label}</DropdownMenuLabel>
            {links.map(([title, path]) => (
              <DropdownMenuItem key={title} asChild><Link to={path}>{title}</Link></DropdownMenuItem>
            ))}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}